; GHOST TRAIN (SFC) — the stage card's NEW! plate on BG2 (tools/cards.js prepPlate, plateTiles, plateRecord).
; As sprites beside the marquee, its chains, the peeking ghost and the ticket the plate would take ~165 of the 128, so
; the marquee used to roll up out of sight before it rose (こあ 2026-12-19「上のゲームカードが消える」). Now the box —
; its picture with the words drawn in, a language's own tiles — is BG2 map rows 0 … nr−1 (the mid's rows 0-11 are
; empty on every stage with a plate: its sky), shown in a band of lines by channel 6's scroll, its tiles in front of
; the world and the mid (priority); only the NEW! tag is sprites (the card's last group, its motion card_pdy). The rows
; go into the map the frame before it shows (the caption done) and are cleared at the card's end; while they are
; there, BG2 is off (TM) on the lines where its own scroll would show them (the sky above): the plate would be there too.
; Code in bank $83 (CODE3). Its variables in bank $7F's spare block, after jp.s's; its slots in JPW (free in a card).

PL = JPV+100
pl_on = PL                   ; 1 = the card has a plate: its tiles in BG2 slots, its rows in the map
pl_nr = PL+2                 ; its map rows
pl_h = PL+4                  ; the band's lines
pl_y = PL+6                  ; the band's first line at rest (the tag's motion, card_pdy, added)
pl_n = PL+8                  ; its tiles (slots taken from the shared stack)
pl_sw = PL+10                ; the frame before it shows (the movie's swap)
pl_p = PL+12                 ; its record (24-bit)
pl_pal = PL+16               ; 1 = BG palette 7 is the plate's
pl_vis = PL+18               ; 1 = the band shows this frame (CardFit keeps the game's sprites off it): lines b0 … b1−1
pl_b0 = PL+20
pl_b1 = PL+22
pl_map = PL+24               ; 1 = its rows are in the map (from the frame before it shows: before, the rows stay empty)
pl_pt = PL+26                ; the pool's first tile (PL_DATA's bank)
PL_SL = $7FEA00              ; its slots (words: its tiles', then the cells' with words; bank $7F's spare block)
PL_MAP = $7FEC00             ; its map rows as they go to VRAM (8 × 64 bytes at most), then zeros to clear them
PJ = JPW                     ; (PlBgLoad: JPW is free while a card plays) the words' dots, columns 8-31 × 64 rows
PJB = PJ-8*64
PJS = JPW+1536               ; their shadow's
PJC = JPW+3072               ; per row its colour (64)
PZ = JPW+3264                ; PlComp's scratch (between the caption's slots JS and the caption's map rows JCM)
zT = PZ                      ; 0, m, sm, m | sm (the plane's dots by its index zI)
zK = PZ+4                    ; ~(m | sm)
zC = PZ+6                    ; the colour zI is for ($FF: none yet)
zI = PZ+8                    ; per plane (4 words): 0-3, bit 0 the text's colour has it, bit 1 the shadow's
zH = PZ+16                   ; the shadow's colour
zX = PZ+18                   ; PJ's index of the tile's row
PZB = JPW+3328               ; the tile the words are drawn into (32 bytes)
PL_LIM = JPV+130             ; scratch: the lines BG2 is off on (its own scroll would show rows 0 … nr−1)
PL_L1 = JPV+132

.segment "CODE3"

; the plates (tools/pack.js → build/plate.bin, here in a code bank's free room): the pool's offset (word), per
; stage × 2 + again its record's offset (words, 0 none), the pool (32 bytes a tile, shared by every plate), the records
PL_DATA: .incbin "plate.bin"

; PlBgLoad (CardStart, forced blank, after the caption; cm the movie): the plate's tiles from the pool (PL_DATA) into
; slots from the shared stack, the language's words drawn into its cells that have them (PlText, PlComp: each its own
; slot), its rows' entries into PL_MAP. The record (tools/cards.js plateRecord): 0 rows, 1 the band's lines, 2 its
; first line (word), 4 the colours (15 words), 34 its tiles (word), 36 / 38 / 40 the map's, the English lines', the
; Japanese lines' offsets, 42 the shadow's colour, 43 / 44 the cells the English / Japanese words go into, 46 its
; tiles' numbers in the pool (words); the map: rows × 32 words (0 none, else its tile + 1 | flips)
PlBgLoad:
  AI16
  lda #0
  sta f:pl_on
  sta f:pl_vis
  sta f:pl_pal
  sta f:pl_map
  lda f:jp_card
  asl
  tax
  lda f:PL_DATA+2,x
  bne :+
  rtl
: clc
  adc #.loword(PL_DATA)
  sta p0
  sta f:pl_p
  lda #^PL_DATA
  sta p0+2
  sta p1+2
  sta f:pl_p+2
  lda f:PL_DATA
  clc
  adc #.loword(PL_DATA)
  sta f:pl_pt
  lda [p0]
  and #$FF
  sta f:pl_nr
  ldy #1
  lda [p0],y
  and #$FF
  sta f:pl_h
  iny
  lda [p0],y
  sta f:pl_y
  ; the frame it shows after: the movie's swap (after the motion: T × 3, then the plate's T words)
  ldy #68
  lda [cm],y
  sta t0
  lda card_T
  asl
  asl
  clc
  adc card_T
  adc t0
  tay
  lda [cm],y
  and #$FF
  sta f:pl_sw
  ; its slots: its tiles and the cells the words go into (none left over: no plate rather than the layers' slots run dry)
  ldy #34
  lda [p0],y
  sta f:pl_n
  ldy #43
  lda f:jp_lang
  beq :+
  iny
: lda [p0],y
  and #$FF
  clc
  adc f:pl_n
  sta t0
  lda st_n+2
  sec
  sbc t0
  bcs :+
  rtl
: cmp #16
  bcs :+
  rtl
: ; the language's words: their dots, their shadow, the rows' colours
  ldy #38
  lda f:jp_lang
  beq :+
  ldy #40
: lda [p0],y
  sta f:jp_t5
  ldy #42
  lda [p0],y
  and #$FF
  sta f:zH
  jsr PlText
  ; its tiles' slots
  ldx #0
@s: txa
  lsr
  cmp f:pl_n
  beq @sd
  dec st_n+2
  lda st_n+2
  asl
  adc st_free+2
  phx
  tax
  lda f:$7F0000,x
  plx
  sta f:PL_SL,x
  inx
  inx
  bra @s
@sd: ; its tiles from the pool
  ldx #0
@t: txa
  lsr
  cmp f:pl_n
  beq @td
  phx
  txa
  clc
  adc #46
  tay
  jsr @pool
  lda #^PL_DATA
  sta t7
  lda f:PL_SL,x
  asl
  asl
  asl
  asl                        ; × 16 words (slots count from $0000)
  ldx p2
  ldy #32
  jsl DmaVram
  plx
  inx
  inx
  bra @t
@td: ; the map: its entries (slot − 256, palette 7, priority, the flips), a cell with words its own composed tile
  ldy #36
  lda [p0],y
  clc
  adc p0
  sta p1
  lda f:pl_nr
  xba
  lsr
  lsr
  lsr
  sta f:jp_t4                ; cells
  lda #0
  sta f:jp_t6                ; the cell
  sta f:zT
  lda #$FF
  sta f:zC
@e: lda f:jp_t6
  asl
  tay
  lda [p1],y
  sta f:jp_t8                ; its entry
  lda f:jp_t6
  and #31
  sec
  sbc #8
  bcc @pe                    ; (columns 0-7: no words)
  xba
  lsr
  lsr                        ; (column − 8) × 64
  sta t0
  lda f:jp_t6
  and #$FFE0
  lsr
  lsr                        ; + its first row (cell row × 8)
  clc
  adc t0
  sta f:jp_t7
  tax
  lda f:PJ,x
  ora f:PJ+2,x
  ora f:PJ+4,x
  ora f:PJ+6,x
  ora f:PJS,x
  ora f:PJS+2,x
  ora f:PJS+4,x
  ora f:PJS+6,x
  beq @pe
  jsr @comp
  bra @put
@pe: lda f:jp_t8
  beq @put
  and #$3FF
  dec a
  asl
  tax
  lda f:PL_SL,x
  sec
  sbc #256
  ora #$3C00
  sta t0
  lda f:jp_t8
  and #$C000
  ora t0
@put: pha
  lda f:jp_t6
  asl
  tax
  pla
  sta f:PL_MAP,x
  lda f:jp_t6
  inc a
  sta f:jp_t6
  cmp f:jp_t4
  beq :+
  jmp @e
:
  lda #1
  sta f:pl_on
  rtl
; p2 = the pool's tile for the record's word at Y (its number × 32)
@pool: lda [p0],y
  asl
  asl
  asl
  asl
  asl
  clc
  adc f:pl_pt
  sta p2
  lda #^PL_DATA
  sta p2+2
  rts
; a cell with words: a slot of its own; its tile (none: empty) with the words drawn in (PlComp) → A = its entry
@comp: dec st_n+2
  lda st_n+2
  asl
  adc st_free+2
  tax
  lda f:$7F0000,x
  pha
  lda f:pl_n
  asl
  tax
  pla
  sta f:PL_SL,x
  sta f:jp_t3
  lda f:pl_n
  inc a
  sta f:pl_n
  lda f:jp_t8
  beq @c0
  and #$3FF
  dec a
  asl
  adc #46
  tay
  jsr @pool
  ldy #30
: lda [p2],y
  tyx
  sta f:PZB,x
  dey
  dey
  bpl :-
  bra @cd
@c0: ldx #30
  lda #0
: sta f:PZB,x
  dex
  dex
  bpl :-
@cd: phb
  A8
  lda #^PJ
  pha
  plb
  A16
  lda f:jp_t7
  tax
  jsr PlComp
  plb
  lda #^PZB
  sta t7
  lda f:jp_t3
  asl
  asl
  asl
  asl
  ldx #.loword(PZB)
  ldy #32
  jsl DmaVram
  lda f:jp_t3
  sec
  sbc #256
  ora #$3C00
  rts

; PlText (AI16; p0 the record, jp_t5 the language's lines' offset): the lines into PJ — columns 8-31 of 8 dots × 64
; rows from the box's top, a byte a column a row (its dots: PJB + column × 64 + row) — their shadow (PJS) and per row
; its colour (PJC). A line: column, row, colour, font (0 the arcade font FONT7, 7 rows; 1 tools/jp.js's, 16), its
; codes, 0.
PlText:
  ldx #0
  lda #0
: sta f:PJ,x
  inx
  inx
  cpx #3136
  bne :-
  lda f:jp_t5
  tay
  lda [p0],y
  and #$FF
  sta f:jp_t0                ; lines
  iny
@ln: lda f:jp_t0
  bne :+
  jmp PlShadow
: dec a
  sta f:jp_t0
  lda [p0],y                 ; x (column), y
  and #$FF
  asl
  asl
  asl
  asl
  asl
  asl
  sta f:jp_t1                ; the column × 64
  iny
  lda [p0],y
  and #$FF
  sta f:jp_t2                ; the row
  clc
  adc f:jp_t1
  sta f:jp_t1                ; JL's index of the line's first dots
  iny
  lda [p0],y
  and #$FF
  sta f:jp_t3                ; the colour
  iny
  lda [p0],y
  and #$FF
  sta f:jp_t4                ; 1: Japanese (16 rows a unit), 0: the arcade font (7 rows)
  iny
  ; its rows' colour
  lda f:jp_t4
  beq :+
  lda #9                     ; (16 rows; 7 for the arcade font)
: clc
  adc #7
  sta t1
  lda f:jp_t2
  tax
  lda f:jp_t3
  A8
: sta f:PJC,x
  inx
  dec t1
  bne :-
  A16
  ; the codes
@c: lda [p0],y
  and #$FF
  bne :+
  iny
  bra @ln
: iny
  phy
  sta t0
  lda f:jp_t4
  bne @jp
  ; arcade: FONT7 rows of (code − 32)
  lda t0
  sec
  sbc #32
  asl
  asl
  asl
  tax
  lda f:jp_t1
  tay
  lda #7
  sta t1
  A8
: lda f:FONT7,x
  phx
  tyx
  sta f:PJB,x
  plx
  inx
  iny
  dec t1
  bne :-
  A16
  lda f:jp_t1
  clc
  adc #64
  sta f:jp_t1
  ply
  bra @c
@jp: lda t0
  asl
  asl
  asl
  asl
  asl
  tax
  jsr @unit
  lda t0
  cmp #JP_FULL0
  bcc :+
  lda t0
  asl
  asl
  asl
  asl
  asl
  tax
  inx
  jsr @unit
: ply
  jmp @c
; a unit: the font's rows at X (+2 a row) into the column at jp_t1, the column on
@unit: lda f:jp_t1
  tay
  lda #16
  sta t1
  A8
: lda f:JP_FONT,x
  phx
  tyx
  sta f:PJB,x
  plx
  inx
  inx
  iny
  dec t1
  bne :-
  A16
  lda f:jp_t1
  clc
  adc #64
  sta f:jp_t1
  rts

; the words' shadow: one down and one right of their dots, where they are not (bank $7E the data bank)

; the words' shadow: one down and one right of their dots, where they are not (bank $7E the data bank)
PlShadow:
  .a16
  .i16
  phb
  A8
  lda #^PJ
  pha
  plb
  ldx #0
@s: txa
  and #63
  beq @z                     ; (row 0: none)
  lda PJ-1,x
  lsr
  sta t0
  cpx #64
  bcc :+                     ; (column 8: nothing on its left)
  lda PJ-65,x
  ror
  ror
  and #$80
  ora t0
  sta t0
: lda PJ,x
  eor #$FF
  and t0
@z: sta PJS,x
  inx
  cpx #1536
  bne @s
  A16
  plb
  rts

; PlComp (AI16, the data bank $7E; X = PJ's index of the cell's first row: column × 64 + row): the words drawn into
; the tile at PZB. Per row: m = the words' dots, sm = their shadow; each plane: (b & ~(m | sm)) | (m if the row's
; colour has the bit) | (sm if the shadow's has). zI is kept for the colour zC (set zC to $FF to start).
PlComp:
  stx zX
  ldy #0
@y: ldx zX
  A8
  lda PJ,x
  sta zT+1                   ; m
  ora PJS,x
  bne :+
  jmp @ny
:
  sta zT+3                   ; m | sm
  eor #$FF
  sta zK
  lda PJS,x
  sta zT+2                   ; sm
  A16
  txa
  and #63
  tax
  A8
  lda PJC,x
  cmp zC
  beq @pl
  sta zC
  sta t1
  lda zH
  sta t1+1
  ldx #0
: lda #0
  lsr t1
  rol a
  lsr t1+1
  bcc :+
  ora #2
: sta zI,x
  stz zI+1,x
  inx
  inx
  cpx #8
  bne :--
@pl: lda PZB,y
  and zK
  ldx zI
  ora zT,x
  sta PZB,y
  lda PZB+1,y
  and zK
  ldx zI+2
  ora zT,x
  sta PZB+1,y
  lda PZB+16,y
  and zK
  ldx zI+4
  ora zT,x
  sta PZB+16,y
  lda PZB+17,y
  and zK
  ldx zI+6
  ora zT,x
  sta PZB+17,y
@ny: A16
  inc zX
  iny
  iny
  cpy #16
  beq :+
  jmp @y
:
  rts

; PlBgEnd (CardEnd2): the rows cleared, the slots back on the stack
PlBgEnd:
  AI16
  lda f:pl_on
  bne :+
  rtl
: lda #0
  sta f:pl_on
  sta f:pl_vis
  lda f:pl_map
  beq @ns
  lda #0
  sta f:pl_map
  ldx #0
: sta f:PL_MAP,x
  inx
  inx
  cpx #8*64
  bne :-
  jsr PlMapPush
@ns: lda f:pl_n
  asl
  tax
@s: cpx #0
  beq @d
  dex
  dex
  lda st_n+2
  asl
  adc st_free+2
  tay
  lda f:PL_SL,x
  phx
  tyx
  sta f:$7F0000,x
  plx
  inc st_n+2
  bra @s
@d: rtl

; PL_MAP (bank $7E) → the map's rows 0 … nr − 1 (one entry: the rows are one run in VRAM)
PlMapPush:
  lda #^PL_MAP
  sta t7
  lda #$80
  sta t6
  lda f:pl_nr
  xba
  lsr
  lsr
  tay
  lda #VR_MAP2
  ldx #.loword(PL_MAP)
  jsl VqPush
  rts

; PlHdma (card.s CapHdma, no caption this frame; hd6_want is 1): from the frame before the plate shows, carry set =
; tables built: TM (BG2 off where its own scroll would show the plate's rows), channel 6 (BG2's own scroll, and the
; band's lines from map row 0 when it is on screen). That frame its rows go into the map.
PlHdma:
  AI16
  lda #0
  sta f:pl_vis
  lda f:pl_on
  bne :+
@no: clc
  rtl
: lda card_t
  cmp f:pl_sw
  bcc @no
  lda f:pl_map
  bne :+
  lda #1
  sta f:pl_map
  jsr PlMapPush
: lda #215                   ; (no band: the TM's world lines all by the rows' test)
  sta cq_y
  sta cq_e
  lda card_t
  cmp f:pl_sw
  beq @tab
  lda f:pl_y
  clc
  adc f:card_pdy
  cmp #215
  bpl @tab
  cmp #16
  bpl :+
  lda #16
: sta cq_y
  sta f:pl_b0
  lda f:pl_y
  clc
  adc f:card_pdy
  adc f:pl_h
  cmp #215
  bmi :+
  lda #215
: sta cq_e
  sta f:pl_b1
  cmp cq_y
  beq @nb
  bmi @nb
  lda #1
  sta f:pl_vis
  bra @pal
@nb: lda #215
  sta cq_y
  sta cq_e
  bra @tab
@pal: ; its colours, once (BG palette 7: the caption's gold is done with by now)
  lda f:pl_pal
  bne :+
  lda #1
  sta f:pl_pal
  lda f:pl_p+2
  sta t7
  lda f:pl_p
  clc
  adc #4
  tax
  ldy #30
  lda #113
  jsl CgPush
: ; --- TM: the HUD's lines as the game's, the world's (BG2 off where its own scroll shows rows 0 … nr − 1), the band
@tab: lda f:pl_nr
  asl
  asl
  asl
  inc a
  inc a
  sta f:PL_LIM               ; (a line more each side than the rows' own: the scroll's line is one off)
  ldx hd_set
  A8
  lda #8
  sta f:hd_tm,x
  sta f:hd_tm+2,x
  lda #$14
  sta f:hd_tm+1,x
  lda #$04
  sta f:hd_tm+3,x
  A16
  inx
  inx
  inx
  inx
  lda #16
  ldy cq_y
  jsr @rng
  lda #$17
  sta cq_v
  lda cq_e
  sec
  sbc cq_y
  jsr @tm
  lda cq_e
  ldy #215
  jsr @rng
  lda #$14
  sta cq_v
  lda #9
  jsr @tm
  A8
  lda #0
  sta f:hd_tm,x
  A16
  ; --- channel 6: BG2's own scroll, the band (line y shows the plate's row y − its first line), its own again
  ldx hd_set
  lda cq_y
  ldy #0
  jsr @s6
  lda #0
  sec
  sbc cq_y
  dec a
  sta cq_v
  lda cq_e
  sec
  sbc cq_y
  ldy #1
  jsr @s6
  lda #1
  ldy #0
  jsr @s6
  A8
  lda #0
  sta f:hd_col,x
  A16
  sec
  rtl
; TM for lines A … Y − 1: $15 where BG2's own scroll shows the plate's rows (u = line + VOFS + 2 below PL_LIM), $17 else
@rng: sta t0
  tya
  sta f:PL_L1
@r1: lda t0
  cmp f:PL_L1
  bcs @rd
  clc
  adc sh_bg2v
  inc a
  inc a
  and #$FF
  sta t1                     ; u
  cmp f:PL_LIM
  bcs @r2
  lda f:PL_LIM               ; off: up to PL_LIM
  sec
  sbc t1
  ldy #$15
  bra @r3
@r2: lda #256                ; on: up to the wrap
  sec
  sbc t1
  ldy #$17
@r3: sta t2                  ; the run: no further than the range's end
  lda f:PL_L1
  sec
  sbc t0
  cmp t2
  bcs :+
  sta t2
: sty cq_v
  lda t2
  jsr @tm
  lda t0
  clc
  adc t2
  sta t0
  bra @r1
@rd: rts
; TM: A lines (0 none) of cq_v
@tm: cmp #0
  beq @tmd
  cmp #128
  bcc :+
  sbc #127
  pha
  lda #127
  jsr @tm1
  pla
  bra @tm
: jsr @tm1
@tmd: rts
@tm1: A8
  sta f:hd_tm,x
  lda cq_v
  sta f:hd_tm+1,x
  A16
  inx
  inx
  rts
; channel 6: A lines (split at 127); Y = 0: BG2's own scroll, 1: (0, cq_v)
@s6: cmp #0
  beq @s6d
  cmp #128
  bcc :+
  sbc #127
  pha
  lda #127
  jsr @s61
  pla
  bra @s6
: jsr @s61
@s6d: rts
@s61: A8
  sta f:hd_col,x
  A16
  cpy #0
  bne :+
  lda sh_bg2h
  sta f:hd_col+1,x
  lda sh_bg2v
  sta f:hd_col+3,x
  bra :++
: lda #0
  sta f:hd_col+1,x
  lda cq_v
  sta f:hd_col+3,x
: txa
  clc
  adc #5
  tax
  rts
