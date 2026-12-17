; GHOST TRAIN (SFC) — the menus (claude/sfc-ghost-spec.md §17): the mode select, the cast page and BEST 10 (with the
; title, story.s, the attract's three pages), the name entry, and the scores kept in the battery-backed SRAM.
; game.js drawSelect / drawAttract / drawEntry / BBSel.entryClock; the data from tools/menu.js.
;
; The screen (mode 1): BG1 a 4bpp canvas of 256 × 224 kept in WRAM ($7F0000, tile n = row × 32 + col) that the ROM
; draws into (the arcade font at any pixel, scale 1 or 2, with its shadow; rectangles) and sends row by row; BG3 the
; night's dots (a dot's twinkle class is its BG3 palette 0-6); sprites for Stella and the faces. A page is drawn whole
; in a forced blank; what appears later is drawn then too and kept out of sight in the map (its tile rows on tile 0,
; which stays blank), what changes colour sits in tile rows of its own under a BG palette of its own.
.segment "CODE1"

CV = $7F0000                 ; the canvas (28 tile rows × 1024 bytes; the game's layer tables at other times)
MV = $7F7000                 ; the menus' variables (long addresses)
mn_t = MV+0                  ; the page's frames
mn_ph = MV+2                 ; the attract's page: 0 the title, 1 the cast, 2 BEST 10
mn_bd = MV+4                 ; BEST 10: the board (gm)
mn_hl = MV+6                 ;   the row shown blinking ($FFFF none)
mn_sel = MV+8                ; the select's row (0 EASY, 1 NORMAL, 2 ARCADE)
mn_ni = MV+10                ; the entry: the letter being set
mn_nm = MV+12                ;   the name (3 glyph codes, words)
mn_turn = MV+18              ; BEST 10's turn of the boards
mn_ret = MV+20               ; a page's end: 0 its time, 2 START
mn_sec = MV+22               ; the entry's clock: the seconds and the bar as last drawn
mn_bar = MV+24
mn_rev = MV+26               ; the cast: rows shown so far
mn_dk = MV+28                ; the dots' class hidden now
tx_x = MV+30                 ; CvText: x, y, colour, scale, shadow, the string (long)
tx_y = MV+32
tx_c = MV+34
tx_s = MV+36
tx_sh = MV+38
tx_p = MV+40
rc_x = MV+44                 ; CvRect / CvFrame
rc_y = MV+46
rc_w = MV+48
rc_h = MV+50
rc_c = MV+52
mn_dirty = MV+56             ; per tile row: 1 = to send (28 bytes)
mn_up = MV+84                ; the next row to look at
mn_lp = MV+88                ; the list's pointer (long)
mn_str = MV+96               ; a string made here (32 bytes)
mn_cg = MV+128               ; CGRAM 0-31 (BG3's palettes: the dots), 64 bytes
mn_cg4 = MV+192              ; BG palette 4 (BEST 10's blinking row), 32 bytes
mn_map = MV+$200             ; BG1's map (32 × 28 words)
mn_ck = MV+$108             ; the entry: the clock's tiles in palette 3
mck_s = MV+$100               ; the clock as drawn: the seconds, the shake, the bar
mck_sh = MV+$102
mck_b = MV+$104
mn_hid = MV+$900             ; per tile row: 1 = hidden (on tile 0)
mn_pal = MV+$920             ; per tile row: its palette (2-5)

MN_VMAP = $3800              ; VRAM: the canvas's tiles at 0, its map; BG3's tiles, map; sprites at VR_OBJ
MN_VB3T = $4000
MN_VB3M = $5C00

SRAM = $700000               ; 'GHST', version, plays (2), the last mode, the last name (3), …, the boards, the sum
SR_VER = 4
SR_PLAYS = 5
SR_GM = 7
SR_NAME = 8
SR_LANG = 12                 ; 0 not chosen (LangDef: the site's), 1 English, 2 Japanese (jp.s jp_lang)
SR_TUT = 11                  ; the tutorial finished once (the select then starts on the last mode, not TUTORIAL)
SR_BD = 14                   ; 3 boards (gm) × 10 × (name 3, 0, score BCD 4)
SR_SUM = 254
SR_VERSION = 1

; ======================================================================================================================
; the SRAM: checked at the reset (made new when its sum is wrong), hi_score from the NORMAL board
SramCheck:
  AI16
  jsr SrSum
  cmp f:SRAM+SR_SUM
  bne @new
  lda f:SRAM
  cmp #$4847                 ; 'GH'
  bne @new
  lda f:SRAM+2
  cmp #$5453                 ; 'ST'
  bne @new
  lda f:SRAM+SR_VER
  and #$FF
  cmp #SR_VERSION
  beq @ok
@new:
  ldx #0
  lda #0
: sta f:SRAM,x
  inx
  inx
  cpx #256
  bne :-
  lda #$4847
  sta f:SRAM
  lda #$5453
  sta f:SRAM+2
  A8
  lda #SR_VERSION
  sta f:SRAM+SR_VER
  A16
  lda #'A'|('A'<<8)
  sta f:SRAM+SR_NAME
  sta f:SRAM+SR_NAME+1
  ldx #0                     ; the three boards: the browser's ten
: phx
  txa
  ldx #80
  jsr Mod
  tax
  lda f:SR_TPL,x
  plx
  sta f:SRAM+SR_BD,x
  inx
  inx
  cpx #240
  bne :-
  jsr SrSave
@ok:
  lda f:SRAM+SR_LANG
  and #$FF
  bne :+
  lda f:LangDef
  and #$FF
  inc a
: dec a
  and #1
.ifdef JA_TEST
  lda #1
.endif
  sta f:jp_lang
  lda #0
  jsr SrHi
  rtl
; SrLang (the title's SELECT): jp_lang kept as chosen
SrLang:
  AI16
  lda f:jp_lang
  inc a
  A8
  sta f:SRAM+SR_LANG
  A16
  jsr SrSave
  rtl
; the language while none is chosen: 0 English, 1 Japanese. The site's player sets it to the site's language (after the
; marker "GTLANG": arcade/retro/app.js) before the ROM starts.
  .byte "GTLANG"
LangDef: .byte 0

; the ten made-up scores (name, 0, BCD)
SR_TPL: .byte "LMI",0, $00,$00,$05,$00, "BOO",0, $00,$00,$04,$00, "GHO",0, $00,$00,$03,$00, "STT",0, $00,$50,$02,$00
  .byte "POP",0, $00,$00,$02,$00, "IMP",0, $00,$50,$01,$00, "PEK",0, $00,$00,$01,$00, "BAL",0, $00,$80,$00,$00
  .byte "BIT",0, $00,$50,$00,$00, "BOX",0, $00,$30,$00,$00

; the sum of bytes 0-253 → A
SrSum:
  .a16
  ldx #0
  stz t0
: lda f:SRAM,x
  and #$FF
  clc
  adc t0
  sta t0
  inx
  cpx #SR_SUM
  bne :-
  lda t0
  eor #$5A5A
  rts
SrSave:
  .a16
  jsr SrSum
  sta f:SRAM+SR_SUM
  rts

; A = gm → X = its board's first byte in SRAM (SR_BD + gm × 80)
SrBoard:
  .a16
  sta t0
  asl
  asl
  clc
  adc t0                     ; × 5
  asl
  asl
  asl
  asl                        ; × 80
  clc
  adc #SR_BD
  tax
  rts
; A = gm → hi_score its board's best
SrHi:
  .a16
  jsr SrBoard
  lda f:SRAM+4,x
  sta hi_score
  lda f:SRAM+6,x
  sta hi_score+2
  rts

; the tutorial's end (tut.s): finished, and NORMAL the select's next choice
SrTutDone:
  AI16
  A8
  lda #1
  sta f:SRAM+SR_TUT
  lda #GM_NORMAL
  sta f:SRAM+SR_GM
  A16
  jsr SrSave
  rtl

SrHiNormal:
  AI16
  lda #GM_NORMAL
  jsr SrHi
  rtl

; ---- the game begins (GameStart): its mode's best on the HUD, the continues (EASY 2, else contStock: 1 + plays / 3,
; at most 2), one more play kept, and the mode as the select's next choice
MnGameStart:
  AI16
  lda f:SRAM+SR_PLAYS
  inc a
  beq :+
  sta f:SRAM+SR_PLAYS
: A8
  lda f:gm
  sta f:SRAM+SR_GM
  A16
  jsr SrSave
  lda f:gm
  jsr SrHi
  jsr ContStock
  sta cont
  lda f:gm
  cmp #GM_EASY
  bne :+
  lda #2
  sta cont
: rtl
ContStock:
  .a16
  lda f:SRAM+SR_PLAYS
  cmp #3
  lda #1
  bcc :+
  inc a
: rts

; ======================================================================================================================
; the canvas

; CvColour: A = a colour (0-15) → t6, t6+1, t7, t7+1 = $FF or 0 per bit plane
CvColour:
  .a16
  ldx #0
  lsr
  bcc :+
  ldx #$FF
: stx t6
  ldx #0
  lsr
  bcc :+
  ldx #$FF00
: pha
  txa
  ora t6
  sta t6
  pla
  ldx #0
  lsr
  bcc :+
  ldx #$FF
: stx t7
  ldx #0
  lsr
  bcc :+
  ldx #$FF00
: txa
  ora t7
  sta t7
  rts

; CvSpan: t0 = x, t1 = y, t2 = 16 dots (bit 15 at x) → those dots in the colour of CvColour. Keeps t0-t2; uses t3-t5,
; p2.
CvSpan:
  .a16
  lda t1
  cmp #224
  bcc :+
  rts
: lda t2
  sta t3
  lda t0
  sta t4
  bpl @xp
@neg: asl t3                  ; (left of the screen: the dots off it go)
  inc t4
  bmi @neg
@xp: lda t4
  cmp #256
  bcc :+
  rts
: and #7
  tay
  lda t3
  stz t5
  cpy #0
  beq @s0
@sh: lsr a
  ror t5
  dey
  bne @sh
@s0: sta t3                  ; t3: the 1st byte (high), the 2nd (low); t5 high byte: the 3rd
  ; the canvas byte: (y >> 3) × 1024 + (y & 7) × 2 + col × 32
  lda t1
  and #$F8
  xba
  lsr                        ; × 128 → (y >> 3) × 1024
  sta p2
  lda t1
  and #7
  asl
  ora p2
  sta p2
  lda t4
  and #$F8
  asl
  asl                        ; col × 32
  clc
  adc p2
  tax
  lda t1                     ; (this row to send)
  lsr
  lsr
  lsr
  phx
  tax
  A8
  lda #1
  sta f:mn_dirty,x
  plx
  ; byte 1
  lda t3+1
  beq :+
  jsr CvByte
: lda t4
  cmp #256-8
  bcs @r8
  A16
  txa
  clc
  adc #32
  tax
  A8
  lda t3
  beq :+
  jsr CvByte
: lda t4+1                   ; (x ≥ 256 − 16: no 3rd byte)
  bne @r8
  lda t4
  cmp #256-16
  bcs @r8
  A16
  txa
  clc
  adc #32
  tax
  A8
  lda t5+1
  beq @r8
  jsr CvByte
@r8: A16
  rts

; CvByte: (8-bit A) the mask → the 8 dots at canvas byte X set to the colour where it is 1
CvByte:
  .a8
  sta p2+2                   ; m
  eor #$FF
  sta p2+3                   ; ~m
  lda p2+2
  and t6
  sta p2
  lda f:CV,x
  and p2+3
  ora p2
  sta f:CV,x
  lda p2+2
  and t6+1
  sta p2
  lda f:CV+1,x
  and p2+3
  ora p2
  sta f:CV+1,x
  lda p2+2
  and t7
  sta p2
  lda f:CV+16,x
  and p2+3
  ora p2
  sta f:CV+16,x
  lda p2+2
  and t7+1
  sta p2
  lda f:CV+17,x
  and p2+3
  ora p2
  sta f:CV+17,x
  rts

; CvRect: rc_x, rc_y, rc_w, rc_h, rc_c (x, y ≥ 0; inside the screen): per row the part before a byte's edge and
; the last dots as spans, the whole bytes between straight in
CvRect:
  .a16
  lda f:rc_c
  jsr CvColour
  lda f:rc_y
  sta t1
  lda f:rc_h
  sta p1                     ; rows left
  bne @row
  rts
@row: lda f:rc_x
  sta t0
  lda f:rc_w
  sta p1+2                   ; dots left
  ; the head: up to the next byte's edge
  lda t0
  and #7
  beq @body
  eor #7
  inc a                      ; 8 − (x & 7)
  cmp p1+2
  bcc :+
  lda p1+2
: pha
  jsr RcMask
  jsr CvSpan
  pla
  pha
  clc
  adc t0
  sta t0
  lda p1+2
  sec
  sbc 1,s
  sta p1+2
  pla
@body: lda p1+2
  lsr
  lsr
  lsr
  beq @tail
  sta p0                     ; whole bytes
  ; the address (t0 on a byte's edge)
  lda t1
  and #$F8
  xba
  lsr
  sta p2
  lda t1
  and #7
  asl
  ora p2
  sta p2
  lda t0
  and #$F8
  asl
  asl
  clc
  adc p2
  tax
  A8
: lda t6
  sta f:CV,x
  lda t6+1
  sta f:CV+1,x
  lda t7
  sta f:CV+16,x
  lda t7+1
  sta f:CV+17,x
  A16
  txa
  clc
  adc #32
  tax
  A8
  dec p0
  bne :-
  A16
  lda p1+2
  and #$FFF8
  clc
  adc t0
  sta t0
  lda p1+2
  and #7
  sta p1+2
  lda t1                     ; (this row to send)
  lsr
  lsr
  lsr
  tax
  A8
  lda #1
  sta f:mn_dirty,x
  A16
@tail: lda p1+2
  beq @nr
  jsr RcMask
  jsr CvSpan
@nr: inc t1
  dec p1
  beq :+
  jmp @row
:
  rts
; RcMask: A = n (1-16) → t2 = the top n bits
RcMask:
  .a16
  tax
  lda #$FFFF
: dex
  bmi :+
  lsr a
  bra :-
: eor #$FFFF
  sta t2
  rts

; CvText: tx_x, tx_y, tx_c, tx_s (1, 2), tx_sh (0 none), tx_p (long) the string (0 ends; $80 + n the glyph 64 + n,
; $FE the continues' digit) → drawn as D.text: its shadow at +s first
CvText:
  .a16
  lda f:tx_sh
  beq :+
  jsr CvColour
  lda f:tx_s
  pha
  clc
  adc f:tx_x
  sta t0
  pla
  clc
  adc f:tx_y
  sta t1
  jsr CvStr
: lda f:tx_c
  jsr CvColour
  lda f:tx_x
  sta t0
  lda f:tx_y
  sta t1
; CvStr: the string at (t0, t1) in the colour set
CvStr:
  .a16
  lda f:tx_p
  sta p1
  lda f:tx_p+2
  sta p1+2
  ldy #0
@ch: lda [p1],y
  and #$FF
  bne :+
  rts
: phy
  cmp #$FE
  bne :+
  jsr ContStock
  ora #'0'
: cmp #128
  bcs :+
  sec
  sbc #32
  bra :++
: sec
  sbc #64
: asl
  asl
  asl
  sta p0                     ; the glyph's rows in FONT7
  lda f:tx_s
  cmp #2
  beq :+
  jsr CvGlyph1
  bra @adv
: lda t1
  pha
  lda #7
  sta p0+2
@r: ldx p0
  lda f:FONT7,x
  and #$FF
  beq @nx
  pha
  lda f:tx_s
  cmp #2
  beq @s2
  pla
  xba
  sta t2
  jsr CvSpan
  bra @nx
@s2: pla
  asl
  tax
  lda f:MN_DBL,x
  sta t2
  jsr CvSpan
  inc t1
  jsr CvSpan
  dec t1
@nx: inc p0
  lda t1
  clc
  adc f:tx_s
  sta t1
  dec p0+2
  bne @r
  pla
  sta t1
@adv: lda f:tx_s
  asl
  asl
  asl
  clc
  adc t0
  sta t0
  ply
  iny
  jmp @ch

; CvGlyph1: the glyph whose rows start at FONT7 + p0 at (t0, t1), scale 1 (the HUD's table of shifted rows:
; one canvas address a glyph, 2 bytes a row). Keeps t0, t1.
CvGlyph1:
  .a16
  lda t1
  cmp #224-7
  bcc :+
  rts
:
  lda t0
  cmp #256-7
  bcc :+
  rts
:
  ; the dirty rows: y >> 3 and (y + 6) >> 3
  lda t1
  lsr
  lsr
  lsr
  tax
  A8
  lda #1
  sta f:mn_dirty,x
  sta f:mn_dirty+1,x
  A16
  lda t1
  and #$F8
  xba
  lsr
  sta p2
  lda t1
  and #7
  sta t4                     ; the row in the tile
  asl
  ora p2
  sta p2
  lda t0
  and #$F8
  asl
  asl
  clc
  adc p2
  sta t3                     ; the canvas byte
  lda t0
  and #7
  xba
  asl
  sta t5                     ; (shift × 512: the table's row)
  lda #7
  sta t2
  ldy p0
@row: tyx
  lda f:FONT7,x
  and #$FF
  beq @nx
  asl
  ora t5
  tax
  lda f:hud_sht,x
  sta p0+2                   ; high: this cell, low: the next
  ldx t3
  A8
  xba
  beq :+
  jsr CvByte
: lda t0
  cmp #256-8
  bcs @n8
  lda p0+2
  beq @n8
  A16
  txa
  clc
  adc #32
  tax
  A8
  lda p0+2
  jsr CvByte
@n8: A16
@nx: iny
  lda t3
  inc a
  inc a
  sta t3
  inc t4
  lda t4
  cmp #8
  bne :+
  stz t4
  lda t3
  clc
  adc #1024-16
  sta t3
: dec t2
  bne @row
@r: rts

; MnPage: A = low, X = bank: a page drawn in tools/menu.js (n, u, n × (cell, tile), u tiles) → its cells into the
; canvas (by DMA to WRAM; the canvas clear before)
MnPage:
  .a16
  sta p1
  stx p1+2
  lda [p1]
  sta p0                     ; cells
  asl
  asl
  clc
  adc #4
  clc
  adc p1
  sta p0+2                   ; the tiles
  ldy #4
  A8
  lda #<WMDATA
  sta BBAD0
  stz DMAP0
  lda p1+2
  sta A1B0
  lda #1
  sta WMADDH
  A16
@c: lda p0
  bne :+
  rts
: lda [p1],y                 ; the cell → (cell >> 5) × 1024 + (cell & 31) × 32
  pha
  and #$FFE0
  asl
  asl
  asl
  asl
  asl
  sta t0
  pla
  and #31
  asl
  asl
  asl
  asl
  asl
  ora t0
  sta WMADDL
  iny
  iny
  lda [p1],y                 ; the tile
  asl
  asl
  asl
  asl
  asl
  clc
  adc p0+2
  sta A1T0L
  lda #32
  sta DAS0L
  A8
  lda #1
  sta MDMAEN
  A16
  iny
  iny
  dec p0
  bra @c
.macro PAGE sym
  lda #.loword(sym)
  ldx #^sym
  jsr MnPage
.endmacro

; ======================================================================================================================
; a page: the screen set up in a forced blank (the canvas clear, the dots, the sprites' tiles and colours)
MnLoad:
  .a16
  .i16
  jsl ScreenOff
  lda #0
  sta f:st_on
  sta f:sc_on
  jsl HdmaInit
  jsl OamClear
  stz vq_n
  stz vq_bytes
  stz cg_n
  stz hd6_want
  stz hd6_show
  stz sh_bg1h
  stz sh_bg2h
  stz sh_bg2v
  lda #$FFFF                 ; (BG1's line 0 is the screen's top)
  sta sh_bg1v
  lda #0
  sta f:mn_t
  sta f:mn_up
  lda #$FFFF
  sta f:mn_dk
  lda #0
  sta f:mn_ck
  jsl HudShtL               ; (the font's shifted rows: hud.s)
  ; the canvas clear (WRAM by DMA from a zero), its rows: none to send, all shown, palette 2
  A8
  stz WMADDL
  stz WMADDM
  lda #1
  sta WMADDH
  lda #$08
  sta DMAP0
  lda #<WMDATA
  sta BBAD0
  ldx #.loword(Zero)
  stx A1T0L
  lda #^Zero
  sta A1B0
  ldx #28*1024
  stx DAS0L
  lda #1
  sta MDMAEN
  A16
  ldx #0
: A8
  lda #0
  sta f:mn_dirty,x
  sta f:mn_hid,x
  lda #2
  sta f:mn_pal,x
  A16
  inx
  cpx #28
  bne :-
  ; VRAM (no clear: the canvas, its map, BG3's tiles and map are all sent whole): BG3's dots, the sprites' tiles
  lda #^MN_DOTT
  sta t7
  lda #MN_VB3T
  ldx #.loword(MN_DOTT)
  ldy #MN_DOTN*16
  jsl LzVram
  lda #^MN_DOTM
  sta t7
  lda #MN_VB3M
  ldx #.loword(MN_DOTM)
  ldy #32*28*2
  jsl LzVram
  ; the sprites: menu1 frame k at tile 32k, menu2 at 128 + 32k
  ldy #0
@f1: phy
  lda #^MN_MENU1
  sta t7
  ldx #.loword(MN_MENU1)
  tya
  jsl FramePtr
  lda 1,s
  xba
  lsr
  lsr
  lsr                        ; × 32
  jsl FrameUpload
  jsl VqFlush
  stz vq_n
  ply
  iny
  cpy #MN_MENU1_N
  bne @f1
  ldy #0
@f2: phy
  lda #^MN_MENU2
  sta t7
  ldx #.loword(MN_MENU2)
  tya
  jsl FramePtr
  lda 1,s
  xba
  lsr
  lsr
  lsr
  clc
  adc #128
  jsl FrameUpload
  jsl VqFlush
  stz vq_n
  ply
  iny
  cpy #MN_MENU2_N
  bne @f2
  ; the colours: the backdrop, the dots (made each 16 frames), the canvas's (BG 2, 3), the select's (4, 5), sprites
  jsr MnDots
  lda #$7F
  sta t7
  lda #0
  ldx #.loword(mn_cg)
  ldy #64
  jsl DmaCgram
  lda #^MN_CPAL
  sta t7
  lda #32
  ldx #.loword(MN_CPAL)
  ldy #64
  jsl DmaCgram
  lda #^MN_SELP
  sta t7
  lda #64
  ldx #.loword(MN_SELP)
  ldy #64
  jsl DmaCgram
  lda #^MN_MENU1_PAL
  sta t7
  lda #128
  ldx #.loword(MN_MENU1_PAL)
  ldy #64
  jsl DmaCgram
  lda #^MN_MENU2_PAL
  sta t7
  lda #160
  ldx #.loword(MN_MENU2_PAL)
  ldy #64
  jsl DmaCgram
  ; the registers
  A8
  lda #$01                   ; mode 1, BG3 low
  sta BGMODE
  stz MOSAIC
  lda #(MN_VMAP >> 8)
  sta BG1SC
  lda #(MN_VB3M >> 8)
  sta BG3SC
  stz BG12NBA
  lda #(MN_VB3T >> 12)
  sta BG34NBA
  lda #$03
  sta OBSEL
  lda #$15                   ; BG1, BG3, OBJ
  sta TM
  stz TS
  stz TMW
  stz TSW
  stz CGWSEL
  stz CGADSUB
  stz W12SEL
  stz W34SEL
  stz WOBJSEL
  stz BG3HOFS
  stz BG3HOFS
  lda #$FF
  sta BG3VOFS
  sta BG3VOFS
  A16
  rts

; MnShow: the canvas and its map sent (in the blank), the screen on
MnShow:
  .a16
  jsr MnMapAll
  lda f:mn_ck
  beq :+
  jsr CkPal
:
  lda #$7F
  sta t7
  lda #0
  ldx #.loword(CV)
  ldy #28*1024
  jsl DmaVram
  lda #$7F
  sta t7
  lda #MN_VMAP
  ldx #.loword(mn_map)
  ldy #28*64
  jsl DmaVram
  ldx #0
  A8
  lda #0
: sta f:mn_dirty,x
  inx
  cpx #28
  bne :-
  A16
  jsl ScreenOn
  rts

; MnMapAll: the map from mn_hid / mn_pal
MnMapAll:
  .a16
  ldy #0
: jsr MnMapRow
  iny
  cpy #28
  bne :-
  rts
; MnMapRow: Y = the tile row → its 32 entries in mn_map (keeps Y)
MnMapRow:
  .a16
  phy
  tyx
  lda f:mn_pal,x
  and #$FF
  xba
  asl
  asl                        ; palette << 10
  ora #$2000                 ; (priority)
  sta t0
  lda f:mn_hid,x
  and #$FF
  sta t1
  tya
  xba
  lsr
  lsr
  lsr                        ; row × 32: the first tile; × 2 the first entry
  sta t2
  asl
  tax
  ldy #32
: lda t1
  beq :+
  lda #0
  bra :++
: lda t2
  ora t0
: sta f:mn_map,x
  inc t2
  inx
  inx
  dey
  bne :---
  ply
  rts
; MnRowSend: Y = the tile row → its map row sent (in the frame's queue)
MnRowSend:
  .a16
  jsr MnMapRow
  tya
  xba
  lsr
  lsr
  lsr                        ; × 32 words
  pha
  asl
  clc
  adc #.loword(mn_map)
  tax
  pla
  clc
  adc #MN_VMAP
  pha
  lda #$7F
  sta t7
  lda #$80
  sta t6
  pla
  phy
  ldy #64
  jsl VqPush
  ply
  rts

; MnDots: mn_cg (CGRAM 0-31): the backdrop black, the dots' classes (game.js nightBack: dot i hidden while
; ((t >> 4) + i) % 7 = 0; its class i % 7, colour 1 = '2', 2 = '4')
MnDots:
  .a16
  lda f:mn_t
  lsr
  lsr
  lsr
  lsr
  ldx #7
  jsr Mod
  sta t0                     ; (t >> 4) % 7
  lda #7
  sec
  sbc t0
  cmp #7
  bcc :+
  lda #0
: sta f:mn_dk                ; the class hidden: (7 − k) % 7
  ldx #0
  ldy #0
@p: lda #C_0
  sta f:mn_cg,x
  tya
  cmp f:mn_dk
  beq @h
  lda #C_2
  sta f:mn_cg+2,x
  lda #C_4
  sta f:mn_cg+4,x
  bra @n
@h: lda #C_0
  sta f:mn_cg+2,x
  sta f:mn_cg+4,x
@n: lda #C_0
  sta f:mn_cg+6,x
  txa
  clc
  adc #8
  tax
  iny
  cpy #8
  bne @p
  rts
; Mod: A % X (A, X < 32768) → A
Mod:
  .a16
  stx t1
: cmp t1
  bcc :+
  sec
  sbc t1
  bra :-
: rts

; MnFrame: the frame's end: the dots' twinkle, rows of the canvas sent (up to 4 a frame), the frame shown
MnFrame:
  .a16
  lda f:mn_t
  and #15
  bne :+
  jsr MnDots
  lda #$7F
  sta t7
  lda #0
  ldx #.loword(mn_cg)
  ldy #64
  jsl CgPush
: lda #4
  sta t3                     ; rows to send
  ldy #28
@r: lda f:mn_up
  tax
  A8
  lda f:mn_dirty,x
  beq @n
  lda #0
  sta f:mn_dirty,x
  A16
  phy
  txa
  xba
  asl
  asl                        ; row × 1024
  pha
  clc
  adc #.loword(CV)
  tax
  pla
  lsr                        ; (words)
  pha
  lda #$7F
  sta t7
  lda #$80
  sta t6
  pla
  ldy #1024
  jsl VqPush
  ply
  dec t3
  beq @d
@n: A16
  lda f:mn_up
  inc a
  cmp #28
  bcc :+
  lda #0
: sta f:mn_up
  dey
  bne @r
@d: A16
  jsl OamEnd
  jsl WaitFrame
  AI16
  lda f:mn_t
  inc a
  sta f:mn_t
  rts

; MnSpr: A = the frame (menu1 0-3, menu2 at 128 + k), X = x, Y = y → drawn
MnSpr:
  .a16
  stx spr_x
  sty spr_y
  pha
  cmp #128
  bcs @m2
  lda #^MN_MENU1
  sta t7
  ldx #.loword(MN_MENU1)
  lda 1,s
  jsl FramePtr
  pla
  xba
  lsr
  lsr
  lsr
  sta spr_tile
  lda #$3000
  sta spr_attr
  jsl DrawFrame
  rts
@m2: lda #^MN_MENU2
  sta t7
  ldx #.loword(MN_MENU2)
  lda 1,s
  sec
  sbc #128
  jsl FramePtr
  pla
  sec
  sbc #128
  xba
  lsr
  lsr
  lsr
  clc
  adc #128
  sta spr_tile
  lda #$3400
  sta spr_attr
  jsl DrawFrame
  rts

; ======================================================================================================================
; the mode select: select.s (SelectRun). Its rows by gm (0 NORMAL, 1 EASY, 2 ARCADE → rows 1, 0, 2, and back)
SEL_ROW: .byte 1, 0, 2

; ======================================================================================================================
; the attract's pages after the title: A = mn_ph (1 the cast, 2 BEST 10) → A = 2 on START (else 0, mn_ph the next)
MenuAttract:
  AI16
  lda f:mn_ph
  cmp #3
  beq @hl
  cmp #2
  beq @sc
  jsr MenuCast
  bra @end
@sc: lda f:mn_turn             ; BEST 10 in turn: ARCADE, EASY, NORMAL, …
  inc a
  cmp #3
  bcc :+
  lda #0
: sta f:mn_turn
  tax
  lda f:SC_TURN,x
  and #$FF
  sta f:mn_bd
  lda #$FFFF
  sta f:mn_hl
@hl: jsr MenuScores
@end: lda f:mn_ret
  cmp #2
  beq @r
  lda f:mn_ph
  inc a
  cmp #3
  bcc :+
  lda #0
: sta f:mn_ph
  lda #0
@r: rtl
SC_TURN: .byte GM_NORMAL, GM_ARCADE, GM_EASY

; MnWaitStart: the frame's end, and START? → carry set
MnStart:
  .a16
  jsr MnFrame
  lda pad_new
  and #PAD_START
  cmp #1
  rts

; ---- the cast (drawAttract 'cast'): a row every 30 frames from 20, the faces still to come (shadows, bobbing, a '?')
; from 200, the two lines at the foot from 220; 480 frames
MenuCast:
  .a16
  jsr MnLoad
  PAGE MN_PG_CAST
  ; out of sight until their time: the rows (tile rows 3 + 3i … 5 + 3i; the last 18-21), the foot (22-23, 25-27)
  ldx #3
  A8
  lda #1
: sta f:mn_hid,x
  inx
  cpx #28
  bne :-
  A16
  lda #0
  sta f:mn_rev
  jsr MnShow
@f: jsl OamBegin
  ; a row more?
  lda f:mn_rev
  cmp #6
  bcs @nr
  asl
  asl
  asl
  asl
  asl
  sec
  sbc f:mn_rev
  sbc f:mn_rev               ; (× 30)
  clc
  adc #19
  cmp f:mn_t
  bcs @nr
  lda f:mn_rev
  jsr CastShow
  lda f:mn_rev
  inc a
  sta f:mn_rev
@nr: lda f:mn_t
  cmp #201
  bne :+
  jsr CastMore
  ldy #21
  jsr CastRow1
  ldy #22
  jsr CastRow1
  ldy #23
  jsr CastRow1
: lda f:mn_t
  cmp #221
  bne :+
  ldy #25
  jsr CastRow1
  ldy #26
  jsr CastRow1
  ldy #27
  jsr CastRow1
: ; the faces of the rows shown
  ldy #0
@fc: tya
  cmp f:mn_rev
  bcs @fd
  phy
  asl
  sta t0
  asl
  clc
  adc t0
  tax                        ; × 6
  lda f:MN_CASTS,x
  sta f:rc_x
  lda f:MN_CASTS+2,x
  sta f:rc_y
  lda 1,s
  beq :+
  clc
  adc #128-1+MF_SHEET0       ; (menu2: sheet0 … bal0 for rows 1-5)
  bra :++
: lda #MF_LUMI
: pha
  lda f:rc_x
  tax
  lda f:rc_y
  tay
  pla
  jsr MnSpr
  ply
  iny
  bra @fc
@fd: ; the faces to come (t > 200): splash, frame, spider at 34 + 18i, 182 + bob; a '?' over them by turns
  lda f:mn_t
  cmp #201
  bcc @nf
  ldy #0
@sh: phy
  tya
  jsr CastBob
  sta f:rc_y                 ; (the bob)
  lda 1,s
  asl
  sta t0
  asl
  asl
  asl
  clc
  adc t0                     ; × 18
  sta f:rc_x
  clc
  adc #34-32
  tax
  lda f:rc_y
  clc
  adc #182-8
  tay
  lda 1,s
  clc
  adc #128+MF_SPLASH0_SH
  jsr MnSpr
  ; '?' when ((t >> 4) + i) % 3 = 0, at 44 + 18i, 178 + bob
  lda f:mn_t
  lsr
  lsr
  lsr
  lsr
  clc
  adc 1,s
  ldx #3
  jsr Mod
  cmp #0
  bne @nq
  lda f:rc_x
  clc
  adc #44-32
  tax
  lda f:rc_y
  clc
  adc #178-8
  tay
  lda #128+MF_QMARK
  jsr MnSpr
@nq: ply
  iny
  cpy #3
  bne @sh
@nf: jsr MnStart
  bcc :+
  lda #2
  sta f:mn_ret
  rts
: lda f:mn_t
  cmp #481
  bcs :+
  jmp @f
:
  lda #0
  sta f:mn_ret
  rts
; CastBob: A = i → round(sin(t / 14 + 2i) × 1.5) (MN_BOB: 256 steps a turn)
CastBob:
  .a16
  asl
  tax
  lda f:BOB_I,x
  pha
  lda f:mn_t
  ldx #745                   ; 256 / (14 × 2π) × 256
  jsr MulQ
  clc
  adc 1,s
  and #$FF
  tax
  pla
  lda f:MN_BOB,x
  and #$FF
  eor #$80
  sec
  sbc #$80
  rts
BOB_I: .word 0, 81, 163      ; 2i in its steps (2 × 256 / 2π)
; MnDiv: A / X (unsigned) → A
MnDiv:
  .a16
  stx t1
  ldx #0
: cmp t1
  bcc :+
  sec
  sbc t1
  inx
  bra :-
: txa
  rts
; CastShow: A = the row (0-5) → its tile rows shown, its sound
CastShow:
  .a16
  pha
  jsr CastName
  lda f:jp_lang
  beq :+
  lda 1,s                    ; (Japanese: the name from tile row 2 + 3i)
  sta t0
  asl
  adc t0
  inc a
  inc a
  tay
  jsr CastRow1
: pla
  sta t0
  asl
  clc
  adc t0
  clc
  adc #3
  tay                        ; 3 + 3i
  jsr CastRow1
  iny
  jsr CastRow1
  iny
  jsr CastRow1
  lda t0
  cmp #5
  bne :+
  iny
  jsr CastRow1
: rts
; CastName: A = the row: its name (MN_CASTN) in English at (36, 26 + 25i) or Japanese at (36, 19 + 25i), its
; colour, the shadow '0'
CastName:
  .a16
  sta t0
  asl
  asl
  asl
  tax                        ; × 8
  lda t0
  asl
  asl
  asl
  asl
  asl
  sec
  sbc t0
  sbc t0
  sbc t0
  sbc t0
  sbc t0
  sbc t0
  sbc t0                     ; × 25
  clc
  adc #26
  sta f:tx_y
  lda #36
  sta f:tx_x
  lda f:MN_CASTN+6,x
  and #$FF
  sta f:tx_c
  lda f:jp_lang
  beq :+
  inx
  inx
  inx
  lda f:tx_y
  sec
  sbc #7
  sta f:tx_y
: lda f:MN_CASTN,x
  sta f:tx_p
  lda f:MN_CASTN+2,x
  and #$FF
  sta f:tx_p+2
  bra CastTx
; CastMore: AND MORE YET UNSEEN...!? at (64, 178), or the Japanese at (64, 174), in 'x'
CastMore:
  .a16
  lda #64
  sta f:tx_x
  lda #MN_K_x
  sta f:tx_c
  lda f:jp_lang
  bne :+
  lda #178
  sta f:tx_y
  lda #.loword(MN_MORE)
  sta f:tx_p
  lda #^MN_MORE
  sta f:tx_p+2
  bra CastTx
: lda #174
  sta f:tx_y
  lda #.loword(MN_MOREJ)
  sta f:tx_p
  lda #^MN_MOREJ
  sta f:tx_p+2
CastTx:
  lda #1
  sta f:tx_s
  lda #MN_K_0
  sta f:tx_sh
  lda f:jp_lang
  bne CvJa
  jmp CvText
; CvJa: CvText's for tools/jp.js's codes (16 rows a glyph, its shadow at +1)
CvJa:
  .a16
  lda f:tx_sh
  jsr CvColour
  lda f:tx_x
  inc a
  sta t0
  lda f:tx_y
  inc a
  sta t1
  jsr CvJs
  lda f:tx_c
  jsr CvColour
  lda f:tx_x
  sta t0
  lda f:tx_y
  sta t1
CvJs:
  .a16
  lda f:tx_p
  sta p1
  lda f:tx_p+2
  sta p1+2
  ldy #0
@ch: lda [p1],y
  and #$FF
  bne :+
  rts
: phy
  pha
  asl
  asl
  asl
  asl
  asl
  sta p0
  lda #16
  sta p0+2
@r: ldx p0
  lda f:JP_FONT,x
  xba                        ; (its left byte high; xba's flags are the low byte's)
  cmp #0
  beq :+
  sta t2
  jsr CvSpan
: inc p0
  inc p0
  inc t1
  dec p0+2
  bne @r
  lda t1
  sec
  sbc #16
  sta t1
  pla
  cmp #JP_FULL0
  lda t0
  bcc :+
  adc #7                     ; (+ the carry: 8 more for a wide glyph)
: clc
  adc #8
  sta t0
  ply
  iny
  bra @ch

CastRow1:
  .a16
  phy
  tyx
  A8
  lda #0
  sta f:mn_hid,x
  A16
  jsr MnRowSend
  ply
  rts

; ---- BEST 10 (drawAttract 'scores'): the board mn_bd; the row mn_hl blinking m / 7 every 8 frames; 480 frames
MenuScores:
  .a16
  jsr MnLoad
  lda f:mn_bd
  sta t0
  asl
  adc t0
  tax
  lda f:MN_PG_SCH+2,x
  and #$FF
  pha
  lda f:MN_PG_SCH,x
  plx
  jsr MnPage
  ; the rows: '%2d.' at 44, the name at 84, the score (7 digits) right at 212, y = 36 + 17i; colours m, E, n, then 6
  lda f:mn_bd
  jsr SrBoard
  stx p2+2
  ldy #0
@row: phy
  tya
  asl
  asl
  asl
  asl
  sta t0
  tya
  clc
  adc t0
  clc
  adc #36
  sta f:tx_y
  lda #1
  sta f:tx_s
  sta f:tx_sh                ; (the shadow '0')
  lda 1,s
  cmp #3
  bcc :+
  lda #3
: tax
  lda f:SC_COL,x
  and #$FF
  sta f:tx_c
  lda 1,s
  cmp f:mn_hl
  bne :+
  lda #MN_K_m
  sta f:tx_c
: ; the rank
  lda 1,s
  inc a
  cmp #10
  bcc :+
  lda #('1'|('0'<<8))
  bra :++
: clc
  adc #'0'
  xba
  ora #' '
: sta f:mn_str
  lda #'.'
  sta f:mn_str+2
  lda #44
  jsr ScStr
  ; the name
  ldx p2+2
  lda f:SRAM,x
  sta f:mn_str
  lda f:SRAM+2,x
  and #$FF
  sta f:mn_str+2
  lda #84
  jsr ScStr
  ; the score: 7 digits (D.num(s, 7)), its right at 212 (55 wide → x 157)
  ldx p2+2
  lda f:SRAM+7,x
  jsr Bcd4
  sta f:mn_str
  lda f:SRAM+6,x
  jsr Bcd4
  sta f:mn_str+2
  lda f:SRAM+5,x
  jsr Bcd4
  sta f:mn_str+4
  lda f:SRAM+4,x
  jsr Bcd4
  sta f:mn_str+6
  lda #0
  sta f:mn_str+8
  lda #157
  ldy #.loword(mn_str+1)
  jsr ScStrP
  lda p2+2
  clc
  adc #8
  sta p2+2
  ply
  iny
  cpy #10
  beq :+
  jmp @row
: ; the blinking row: its tile rows in palette 4 (a copy of the canvas's, its 'm' turned to '7' and back)
  lda f:mn_hl
  cmp #10
  bcs @nh
  asl
  asl
  asl
  asl
  clc
  adc f:mn_hl
  clc
  adc #36
  lsr
  lsr
  lsr
  tax
  A8
  lda #4
  sta f:mn_pal,x
  sta f:mn_pal+1,x
  A16
@nh: ldx #0
: lda f:MN_CPAL,x
  sta f:mn_cg4,x
  inx
  inx
  cpx #32
  bne :-
  jsr ScBlink
  lda #$7F
  sta t7
  lda #64
  ldx #.loword(mn_cg4)
  ldy #32
  jsl DmaCgram
  jsr MnShow
@f: jsl OamBegin
  lda f:mn_t
  and #7
  bne :+
  jsr ScBlink
  lda #$7F
  sta t7
  lda #64
  ldx #.loword(mn_cg4)
  ldy #32
  jsl CgPush
: jsr MnStart
  bcc :+
  lda #2
  sta f:mn_ret
  rts
: lda f:mn_t
  cmp #481
  bcc @f
  lda #0
  sta f:mn_ret
  rts
SC_COL: .byte MN_K_m, MN_K_E, MN_K_n, MN_K_6
; ScBlink: palette 4's 'm' as m or 7 by (t >> 3) & 1
ScBlink:
  .a16
  lda f:mn_t
  and #8
  beq :+
  lda #C_m
  bra :++
: lda #C_7
: sta f:mn_cg4+MN_K_m*2
  rts
; ScStr: A = x → mn_str drawn at (x, tx_y) (0 after the string's last)
ScStr:
  .a16
  ldy #.loword(mn_str)
ScStrP:
  sta f:tx_x
  tya
  sta f:tx_p
  lda #^mn_str
  sta f:tx_p+2
  lda p2+2
  pha
  jsr CvText
  pla
  sta p2+2
  rts
; Bcd4: A's low byte (2 BCD digits) → A = their two ASCII digits (low byte the first)
Bcd4:
  .a16
  and #$FF
  pha
  lsr
  lsr
  lsr
  lsr
  ora #'0'
  sta t0
  pla
  and #$0F
  ora #'0'
  xba
  ora t0
  rts

; ======================================================================================================================
; after a game (GAME OVER's end; EASY: after the ending): the name entry when the score makes the board, then BEST 10
; with it blinking; else the title
AfterGame:
  AI16
  ldx #$1FFF
  txs
  lda f:gm
  jsr SrBoard
  lda score+2                ; better than the 10th?
  cmp f:SRAM+72+6,x
  bcc @no
  bne @yes
  lda score
  cmp f:SRAM+72+4,x
  beq @no
  bcs @yes
@no: lda #0
  sta f:mn_ph
  MUS MUS_TITLE
  jml StoryAttract
@yes:
  MUS MUS_ENTRY
  jsr MenuEntry
  jsr EntCommit
  lda #3
  sta f:mn_ph
  MUS MUS_TITLE
  jml StoryAttract

; ---- the name entry (drawEntry / stepEntry): ↑→ / ↓← the letter, A the next, B back, START done; 20 s
EN_X0 = 136-32
EN_Y = 116-8
MenuEntry:
  .a16
  jsr MnLoad
  PAGE MN_PG_ENH
  ; "SCORE nnnnnn" (D.num: 6 digits at least) centred on 128 at y 76
  jsr EntScore
  ; the last name used
  ; (the name in SRAM is bytes: 0, 1, 2 → the words at 0, 2, 4)
  lda f:SRAM+SR_NAME
  and #$FF
  sta f:mn_nm
  lda f:SRAM+SR_NAME+1
  and #$FF
  sta f:mn_nm+2
  lda f:SRAM+SR_NAME+2
  and #$FF
  sta f:mn_nm+4
  lda #0
  sta f:mn_ni
  ldx #0
: phx
  txa
  jsr EntLetter
  plx
  inx
  cpx #3
  bne :-
  ; the clock's tiles (x 214-253, y 3-35: tile rows 0-4, columns 26-31) in palette 3
  lda #$FFFF
  sta f:mck_s
  lda #1
  sta f:mn_ck
  jsr EntClock
  jsr MnShow
@f: jsl OamBegin
  lda #MF_LUMI_CHEER
  ldx #148-32
  ldy #190-8
  jsr MnSpr
  ; the blinking letter: redrawn as its colour turns
  lda f:mn_t
  and #7
  bne :+
  lda f:mn_ni
  jsr EntLetter
: jsr EntClock
  jsr MnFrame
  ; the clock's ticks over the last 5 s, at 0 the name as it stands
  lda #20*60
  sec
  sbc f:mn_t
  beq @done1
  bpl :+
@done1: jmp @done
:
  cmp #301
  bcs :+
  ldx #60
  jsr Mod
  bne :+
  SFX SFX_TICK
: lda f:mn_ni
  asl
  tax
  lda f:mn_nm,x
  jsr AlIndex
  sta t0
  lda pad_new
  bit #PAD_UP|PAD_RIGHT
  beq :+
  lda t0
  inc a
  cmp #AL_N
  bcc @set
  lda #0
  bra @set
: bit #PAD_DOWN|PAD_LEFT
  beq @nk
  lda t0
  dec a
  bpl @set
  lda #AL_N-1
@set: tax
  lda f:AL,x
  and #$FF
  pha
  lda f:mn_ni
  asl
  tax
  pla
  sta f:mn_nm,x
  SFX SFX_MOVE
  lda f:mn_ni
  jsr EntLetter
  jmp @f
@nk: lda pad_new
  bit #PAD_START
  beq :+
  SFX SFX_SELECT
  bra @done
: bit #PAD_B
  beq :+
  SFX SFX_SELECT
  lda f:mn_ni
  inc a
  cmp #3
  bcs @done
  jsr EntNi
  jmp @f
: bit #PAD_A
  bne :+
  jmp @f
: lda f:mn_ni
  bne :+
  jmp @f
: dec a
  pha
  SFX SFX_MOVE
  pla
  jsr EntNi
  jmp @f
@done: rts
; EntNi: A = the letter now set (the old one and the new redrawn)
EntNi:
  .a16
  pha
  lda f:mn_ni
  pha
  lda 3,s
  sta f:mn_ni
  pla
  jsr EntLetter
  pla
  jmp EntLetter
AL: .byte "ABCDEFGHIJKLMNOPQRSTUVWXYZ.-", $83, $80
AL_N = 30
; AlIndex: A = a glyph code → its place in AL (0 if none)
AlIndex:
  .a16
  ldx #0
: sta t0
  lda f:AL,x
  and #$FF
  cmp t0
  beq :+
  lda t0
  inx
  cpx #AL_N
  bne :-
  ldx #0
: txa
  rts
; EntLetter: A = i → the letter i (x 104 + 20i, y 108, scale 2: 'm' blinking when it is being set, else '7') and its
; line (y 126, 14 × 2: 'm' / '9') drawn again
EntLetter:
  .a16
  pha
  asl
  asl
  sta t0
  asl
  asl
  clc
  adc t0                     ; × 20
  clc
  adc #EN_X0
  sta f:rc_x
  sta f:tx_x
  lda #EN_Y
  sta f:rc_y
  sta f:tx_y
  lda #16                    ; (its cell clear: 13 + the shadow 2)
  sta f:rc_w
  lda #16
  sta f:rc_h
  lda #0
  sta f:rc_c
  jsr CvRect
  lda #EN_Y+18
  sta f:rc_y
  lda #14
  sta f:rc_w
  lda #2
  sta f:rc_h
  lda #MN_K_9
  sta f:rc_c
  lda 1,s
  cmp f:mn_ni
  bne :+
  lda #MN_K_m
  sta f:rc_c
: jsr CvRect
  lda #MN_K_7
  sta f:tx_c
  lda 1,s
  cmp f:mn_ni
  bne :+
  lda f:mn_t
  and #8
  beq :+
  lda #MN_K_m
  sta f:tx_c
: lda #2
  sta f:tx_s
  lda #MN_K_0
  sta f:tx_sh
  pla
  asl
  tax
  lda f:mn_nm,x
  and #$FF
  sta f:mn_str
  lda #.loword(mn_str)
  sta f:tx_p
  lda #^mn_str
  sta f:tx_p+2
  jmp CvText
; EntScore: "SCORE " and the score (6 digits at least, leading zeros as D.num), centred on 128, y 76, 'm'
EntScore:
  .a16
  lda #'S'|('C'<<8)
  sta f:mn_str
  lda #'O'|('R'<<8)
  sta f:mn_str+2
  lda #'E'|(' '<<8)
  sta f:mn_str+4
  lda score+2
  xba
  jsr Bcd4
  sta f:mn_str+6
  lda score+2
  jsr Bcd4
  sta f:mn_str+8
  lda score+1
  jsr Bcd4
  sta f:mn_str+10
  lda score
  jsr Bcd4
  sta f:mn_str+12
  lda #0
  sta f:mn_str+14
  ; (8 digits; the leading zeros past 6 dropped)
  ldx #6
@z: lda f:mn_str,x
  and #$FF
  cmp #'0'
  bne @k
  cpx #8
  bcs @k
  inx
  bra @z
@k: ; X: the first digit kept (6 or 7 or 8): move them to after "SCORE "
  txa
  sec
  sbc #6
  sta t0                     ; dropped
  ldy #6
: tyx
  txa
  clc
  adc t0
  tax
  lda f:mn_str,x
  tyx
  A8
  sta f:mn_str,x
  A16
  iny
  cpy #15
  bne :-
  ; its width: (14 − dropped) × 8 − 1 → x = 128 − w / 2
  lda #14
  sec
  sbc t0
  asl
  asl
  asl
  dec a
  lsr
  eor #$FFFF
  sec
  adc #128
  sta f:tx_x
  lda #84-8
  sta f:tx_y
  lda #MN_K_m
  sta f:tx_c
  lda #1
  sta f:tx_s
  lda #MN_K_0
  sta f:tx_sh
  lda #.loword(mn_str)
  sta f:tx_p
  lda #^mn_str
  sta f:tx_p+2
  jmp CvText
; EntClock: the entry's clock (BBSel.clock, not small: a box 37 × 30 at (215, 4) in palette 3: 'TIME', the seconds
; at scale 2, a bar of (37 − 6) × f / limit) drawn when what it shows changes
CK_X = 256-37-4
CK_Y = 4
EntClock:
  .a16
  lda #20*60
  sec
  sbc f:mn_t
  bpl :+
  lda #0
: sta t3                     ; f: the frames left
  ldx #60
  jsr MnDiv
  sta t4
  lda t3
  ldx #60
  jsr Mod
  beq :+
  inc t4                     ; sec = ceil(f / 60)
: lda t3                     ; the bar: round(31 × f / 1200)
  asl
  asl
  asl
  asl
  asl
  sec
  sbc t3                     ; × 31
  clc
  adc #600
  ldx #1200
  jsr MnDiv
  sta t5
  stz t6                     ; the shake (the last 5 s, f % 60 > 50: the digits 1 right)
  lda t4
  cmp #6
  bcs :+
  lda t3
  beq :+
  ldx #60
  jsr Mod
  cmp #51
  bcc :+
  inc t6
: lda t4
  cmp f:mck_s
  bne :+
  lda t6
  cmp f:mck_sh
  bne :+
  lda t5
  cmp f:mck_b
  bne :+
  rts
: lda t4
  sta f:mck_s
  lda t6
  sta f:mck_sh
  lda t5
  sta f:mck_b
  ; the outline '1' (x − 1 … x + bw, y … ; x … , y − 1 …), the box '0', its light edge '3', its dark '1'
  lda #CK_X-1
  ldy #CK_Y
  ldx #39
  stx t0
  ldx #30
  stx t1
  ldx #MN_K1_1
  jsr CkRect
  lda #CK_X
  ldy #CK_Y-1
  ldx #37
  stx t0
  ldx #32
  stx t1
  ldx #MN_K1_1
  jsr CkRect
  lda #CK_X
  ldy #CK_Y
  ldx #37
  stx t0
  ldx #30
  stx t1
  ldx #MN_K1_0
  jsr CkRect
  lda #CK_X
  ldy #CK_Y
  ldx #37
  stx t0
  ldx #1
  stx t1
  ldx #MN_K1_3
  jsr CkRect
  lda #CK_X
  ldy #CK_Y
  ldx #1
  stx t0
  ldx #30
  stx t1
  ldx #MN_K1_3
  jsr CkRect
  lda #CK_X
  ldy #CK_Y+29
  ldx #37
  stx t0
  ldx #1
  stx t1
  ldx #MN_K1_1
  jsr CkRect
  lda #CK_X+36
  ldy #CK_Y
  ldx #1
  stx t0
  ldx #30
  stx t1
  ldx #MN_K1_1
  jsr CkRect
  ; 'TIME' (centred on x + 19, y + 3; 'p' the last 5 s, else '6'; no shadow)
  lda #'T'|('I'<<8)
  sta f:mn_str
  lda #'M'|('E'<<8)
  sta f:mn_str+2
  lda #0
  sta f:mn_str+4
  lda #CK_X+19-15
  sta f:tx_x
  lda #CK_Y+3
  sta f:tx_y
  lda #1
  sta f:tx_s
  lda #0
  sta f:tx_sh
  lda #MN_K1_6
  jsr CkLast
  sta f:tx_c
  jsr CkText
  ; the seconds, 2 digits at scale 2, centred + the shake, y + 12; 'p' / 'm', shadow '1'
  lda f:mck_s
  ldx #10
  jsr MnDiv
  ora #'0'
  sta f:mn_str
  lda f:mck_s
  ldx #10
  jsr Mod
  ora #'0'
  A8
  sta f:mn_str+1
  A16
  lda #0
  sta f:mn_str+2
  lda f:mck_sh
  clc
  adc #CK_X+19-15
  sta f:tx_x
  lda #CK_Y+12
  sta f:tx_y
  lda #2
  sta f:tx_s
  lda #MN_K1_1
  sta f:tx_sh
  lda #MN_K1_m
  jsr CkLast
  sta f:tx_c
  jsr CkText
  ; the bar (x + 3, y + 27, its width, 1 high): 'q' the last 5 s, else 'n'
  lda f:mck_b
  beq @nb
  sta t0
  lda #1
  sta t1
  lda #MN_K1_n
  jsr CkLast
  cmp #MN_K1_p
  bne @bc
  lda #MN_K1_q
@bc: tax
  lda #CK_X+3
  ldy #CK_Y+27
  jmp CkRect
@nb: rts
; CkLast: A = the colour → 'p' instead over the last 5 s
CkLast:
  .a16
  pha
  lda f:mck_s
  cmp #6
  pla
  bcs :+
  lda #MN_K1_p
: rts
; CkRect: A = x, Y = y, t0 = w, t1 = h, X = colour
CkRect:
  .a16
  sta f:rc_x
  tya
  sta f:rc_y
  lda t0
  sta f:rc_w
  lda t1
  sta f:rc_h
  txa
  sta f:rc_c
  jmp CvRect
; CkPal: the clock's tiles (columns 26-31 of tile rows 0-4) in palette 3
CkPal:
  .a16
  ldx #26*2
@r: ldy #6
: lda f:mn_map,x
  and #$E3FF
  ora #(3<<10)
  sta f:mn_map,x
  inx
  inx
  dey
  bne :-
  txa
  clc
  adc #64-12
  tax
  cpx #5*64
  bcc @r
  rts
; CkText: mn_str at tx_* (the clock's own: its colours are palette 3's)
CkText:
  .a16
  lda #.loword(mn_str)
  sta f:tx_p
  lda #^mn_str
  sta f:tx_p+2
  jmp CvText

; EntCommit: the name and score into the mode's board (after the scores at least as high), the name kept as the last
; one, BEST 10 to show it: mn_bd, mn_hl
EntCommit:
  .a16
  lda f:mn_nm
  A8
  sta f:SRAM+SR_NAME
  lda f:mn_nm+2
  sta f:SRAM+SR_NAME+1
  lda f:mn_nm+4
  sta f:SRAM+SR_NAME+2
  A16
  lda f:gm
  sta f:mn_bd
  jsr SrBoard
  stx p2                     ; the board
  ; its place: the first row with a lower score
  ldy #0
@p: lda score+2
  cmp f:SRAM+6,x
  bcc @nx
  bne @at
  lda score
  cmp f:SRAM+4,x
  beq @nx
  bcs @at
@nx: txa
  clc
  adc #8
  tax
  iny
  cpy #10
  bne @p
  rts                        ; (not on it: cannot be)
@at: tya
  sta f:mn_hl
  ; rows 9 … i + 1 ← 8 … i
  lda p2
  clc
  adc #72
  tax
: cpy #9
  beq :+
  phy
  lda f:SRAM-8,x
  sta f:SRAM,x
  lda f:SRAM-6,x
  sta f:SRAM+2,x
  lda f:SRAM-4,x
  sta f:SRAM+4,x
  lda f:SRAM-2,x
  sta f:SRAM+6,x
  ply
  txa
  sec
  sbc #8
  tax
  iny
  bra :-
: ; (the copy ran from the bottom up to row i + 1; X is row i now)
  lda f:mn_hl
  asl
  asl
  asl
  clc
  adc p2
  tax
  lda f:SRAM+SR_NAME
  sta f:SRAM,x
  lda f:SRAM+SR_NAME+2
  and #$FF
  sta f:SRAM+2,x
  lda score
  sta f:SRAM+4,x
  lda score+2
  sta f:SRAM+6,x
  jsr SrSave
  rts
