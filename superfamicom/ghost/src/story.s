; GHOST TRAIN (SFC) — the title, the opening (3 panels) and the ending (2 panels), played from the browser game's own
; drawing (tools/extract-story.js → tools/story.js; claude/sfc-ghost-spec.md §16).
;   - a scene has its own VRAM and CGRAM, loaded in a forced blank at its start (StLoad);
;   - BG3: the sky's small things (low priority) and the text box / the title's lines (high); the sky's colour bands are
;     the backdrop, a colour a line (HDMA channel 4 from ROM);
;   - BG2: the front (the mid and what stands before it), changed by runs a frame; the title: the mid strip, scrolled;
;   - BG1: the ferris wheel: its moving cells are re-sent at each step of its turn (32 a spoke, a step every ~11.8
;     frames) into the bank of tiles and the map not shown (two of each), then shown by BG1SC (NMI: StoryNmi);
;     the title's logo and its little track (rows 224-239, shown on the lines 192-207 by HDMA channel 1 on BG1's scroll);
;   - sprites: the movie (127 slots of 16×16, as the CONTINUE? scene), the wheel's 10 cars (8×8);
;   - the beam: the game's flashlight (beam.s BeamBuild through StoryBeam).
; Code in bank $83 (CODE3). Called with jsl / jml; the data bank is $80.

VS_BG3 = $4000               ; VRAM (words): BG3 tiles
VS_M1B = $4C00               ; BG1's second map
VS_M2 = $5000                ; BG2's map (64 × 32 for the title)
VS_M1A = $5800               ; BG1's first map
VS_M3 = $5C00                ; BG3's map
VS_OBJ = $6000
VS_BOX = VS_M3 + 20*32       ; the text box's rows 20-27
SF_TITLE = 1                 ; the header's flags (+30)
SF_FERRIS = 2
SF_LIT = 4
SF_OPEN = 8
SF_END = 16
SF_DRIFT = 32
SF_FIN = 64                  ; EASY's THE END (StEnd*: the fireworks, the ticket, the sign's sweep and bulbs)
ST_FN = 32                   ; the wheel's steps a spoke (tools/extract-story.js FN)
ST_PER = 377                 ; frames a spoke (game.js: a0 = frame / 600, 10 spokes)

.segment "HIBSS"
st_on: .res 2                ; the story is playing (BeamBuild, NMI)
st_bg1sc: .res 2             ; NMI: BG1SC (the wheel's map shown)

; the story's own variables: in the CONTINUE? scene's buffers (never at the same time)
STR = sc_org
sy_h = STR                   ; the scene's header (ST_HDR: tools/story.js)
st_t = STR+64                ; the frame in the scene
st_sc = STR+66
st_tt = STR+68               ; the text's clock (t, or full once A is pressed)
st_tk = STR+70               ; letters shown
st_tot = STR+72              ; letters in all
st_fl = STR+74
st_T = STR+76
st_nobj = STR+78
st_shape = STR+80
st_m = STR+82
st_lx = STR+84
st_ly = STR+86
st_lm = STR+88               ; the m the beam's levels were made for
st_res = STR+90              ; how the scene ended: 0 its end / A, 2 START
st_txt = STR+92              ; the panel's text (24-bit)
st_wt = STR+96               ; the wheel's set (ST_FS entry, 24-bit)
st_ws = STR+100              ; the step shown
st_wa = STR+102              ; frames × 32 mod 377
st_wP = STR+104              ; spokes turned (the cars' labels)
st_wb = STR+106              ; the bank shown (0, 1)
st_wp = STR+108              ; the next step's making: 0 ready, 1 entries, 2 its tiles, 3 its extra tiles, 4 the map
st_wo = STR+110              ; bytes of tiles sent
st_wn = STR+112              ; steps due (the turn ran ahead of the making)
st_nd = STR+114
st_mu = STR+116              ; the most tiles a step
st_df = STR+118              ; the moving cells' first tile
st_r0 = STR+120              ; their rows
st_r1 = STR+122
st_wf = STR+124              ; the wheel's frame (fbase + t)
st_q8 = STR+126              ; ⌊1.6 t⌋ and its remainder (fifths)
st_q8r = STR+128
st_q3 = STR+130              ; ⌊0.3 t⌋ and its remainder (tenths)
st_q3r = STR+132
st_cx = STR+134              ; the cars' centre on screen
st_cy = STR+136
st_dr = STR+138              ; the park's drift ⌊(t + 4) / 10⌋ and its count
st_drc = STR+140
st_bk = STR+142              ; the next step's bank's first tile
st_onc = STR+144             ; 1: the screen is on
st_wc = STR+146              ; the moving cells (24-bit: BG1 map words)
st_obj = STR+256             ; the movie's sprites now: x (s16), y (u8), tile & attributes (5 × 128)
st_row = STR+1024            ; a BG3 map row (64)
st_hib = STR+1088            ; OAM's high table being made (32)
st_r16 = STR+1120            ; BG3's map row TT_HI as loaded (64: the title's HI-SCORE row; the map is packed)
; the title's lines on BG3 (tools/story.js: the same rows): the HI-SCORE under the logo, PUSH START lower down, over the
; midway (こあ2 2026-12-19「PUSH STARTの位置は下の方がいいかも」; it was row 14, the HI-SCORE row 16)
TT_HI = 14
TT_START = 17
st_swi = STR+1184            ; THE END: the sweep's step (0-16: letter 0-6 hot, then none)
st_swc = STR+1186            ; frames to its next step
st_tkx = STR+1188            ; the ticket's x on screen
st_fwu = STR+1190            ; the fireworks' pieces sent this frame
st_cgc = STR+1200            ; CGRAM 32-127 as shown (192: the bulbs' colours are sent from here)
st_fw = STR+1400             ; per burst (16 bytes): per, ph, rx, ry, colour, the look shown (its record's 24-bit address
                             ; low word, + 2 bank), the look wanted (index, $FFFF none), y's drop
FW_PER = 0
FW_PH = 2
FW_RX = 4
FW_RY = 6
FW_COL = 8
FW_LK = 10                   ; (24-bit, 0 bank: none)
FW_WANT = 13                 ; (u8: the look, $FF none)
FW_DROP = 14
FW_SLOT0 = 108               ; the bursts' sprite slots: 108 + 4b + j
st_fx = STR+1480             ; (StFwOam) the burst's centre, its piece's places, count, slot, record byte, tile
st_fy = STR+1482
st_fn = STR+1484
st_fk = STR+1486
st_fj = STR+1488
st_fd = STR+1490
st_ftl = STR+1492
st_fxr = STR+1494
st_fxl = STR+1496
st_fyd = STR+1498
st_fyu = STR+1500

.segment "CODE3"

; ---- StoryTitle: the title, START → the opening → the game (from the reset and after GAME OVER) ----
StoryTitle:
  AI16
  ldx #$1FFF
  txs
.ifdef STORY_TEST
  lda #STORY_TEST
  cmp #6
  bne :+
  jsl StoryTheEnd
  jml GameStart
: cmp #4
  bcc :+
  jsl StoryEnding
  jml GameStart
: cmp #1
  bcc :+
  jmp StOp0
:
.endif
  MUS MUS_TITLE
  lda #0
  sta f:mn_ph
; ---- StoryAttract: the attract's round from the page mn_ph (menu.s: 0 the title, 1 the cast, 2 BEST 10, 3 BEST 10
; showing the name just entered); START → the mode select → the opening → the game
StoryAttract:
  AI16
  ldx #$1FFF
  txs
  jsl SrHiNormal             ; (the title's HI-SCORE: NORMAL's best)
  lda f:mn_ph                ; (5: back from the tutorial, straight to the select)
  cmp #5
  bne @title
  lda #0
  sta f:mn_ph
  bra @sel2
@title:
  lda f:mn_ph
  bne @menu
  lda #0
  jsr StPlay
  cmp #2
  beq @sel
  cmp #4
  bne :+
  jsr StOff
  jsl DebugMenu              ; (debug.s)
  cmp #0
  beq @dbx
  jsr StOff
  jml GameStart
@dbx: MUS MUS_TITLE
  bra @title
: lda #1
  sta f:mn_ph
  bra @title
@menu:
  jsl MenuAttract
  cmp #2
  bne @title
@sel:
  SFX SFX_COIN               ; (startNew: Chip.sfx('coin'), the select)
@sel2:
  jsl SelectRun
  cmp #3
  bne :+
  jml TutStart               ; (TUTORIAL: the lessons, flow.s / tut.s)
: cmp #0
  bne :+
  MUS MUS_TITLE              ; (B: the title again)
  lda #0
  sta f:mn_ph
  bra @title
: MUS MUS_STORY              ; (newGame: Chip.play('story'))
  lda #1
StOp0:
@op: pha
  jsr StPlay
  cmp #2
  beq @go
  pla
  inc a
  cmp #4
  bcc @op
  pha
@go: pla
  jsr StOff
  jml GameStart

; ---- StoryAfterTut (tut.s, the tutorial's end: endTutorial): the title's song, the mode select (NORMAL chosen) ----
StoryAfterTut:
  AI16
  jsr StOff
  MUS MUS_TITLE
  lda #5
  sta f:mn_ph
  jml StoryAttract

; ---- StoryEnding: the two panels after the 16th stage (STAGE CLEAR's end); returns with the screen off ----
StoryEnding:
  AI16
  MUS MUS_FIN                ; (Chip.play('fin'): the ending tune once, its last chord dying away as the second panel turns)
  lda #4
  jsr StPlay
  lda #5
  jsr StPlay
  jsr StOff
  rtl

; ---- StoryTheEnd: EASY's THE END page after the ending (game.js drawTheEnd); returns with the screen off ----
StoryTheEnd:
  AI16
  MUS MUS_FIN                ; (Chip.play('fin'): it closes with the page, END_T)
  lda #6
  jsr StPlay
  jsr StOff
  rtl

; the story's end: the game's own video set-up back
StOff:
  .a16
  .i16
  jsl ScreenOff
  lda #0
  sta f:st_on
  jsl VideoInit
  jsl HdmaInit
  jsl OamClear
  stz vq_n
  stz vq_bytes
  stz cg_n
  stz sh_bg1h
  stz sh_bg1v
  stz sh_bg2h
  stz sh_bg2v
  rts

; ---- StPlay: A = the scene; plays it to its end → A: 0 its end (or A), 2 START ----
StPlay:
  .a16
  .i16
  jsr StLoad
@f: jsr StDraw
  lda f:st_onc
  bne :+
  jsl ScreenOn
  lda #1
  sta f:st_onc
: jsl WaitFrame
  AI16
  lda f:st_fl
  bit #SF_TITLE
  beq @nt
  lda pad                    ; (SELECT + R: the debug mode; a SELECT pressed first had switched the language: back)
  and #PAD_SELECT|PAD_R
  cmp #PAD_SELECT|PAD_R
  bne @nd
  lda pad_new
  and #PAD_SELECT|PAD_R
  beq @nd
  and #PAD_SELECT
  bne :+
  jsr StLangSw
: lda #4
  rts
@nd: lda pad_new
  and #PAD_SELECT
  beq :+
  jsr StLangSw
  bra @adv
: lda pad_new
  and #PAD_A|PAD_B|PAD_START
  beq @adv
  bra @start
@nt: bit #SF_FIN
  beq @nf
  lda f:st_t                 ; THE END: A / START after 150 frames
  cmp #151
  bcc @adv
  lda pad_new
  and #PAD_A|PAD_B|PAD_START
  beq @adv
  lda #0
  rts
@nf: bit #SF_OPEN
  beq @a
  lda pad_new
  and #PAD_START
  beq @a
  lda f:st_t
  cmp #11
  bcc @a
@start: lda #2
  rts
@a: lda pad_new
  and #PAD_A|PAD_B
  beq @adv
  lda f:st_tt
  cmp f:sy_h+45
  bcs @full
  jsr StTextAll              ; typing: all of it now
  bra @adv
@full: beq @adv               ; (A at exactly full: nothing, as the browser)
  lda #0
  rts
@adv: lda f:st_t
  inc a
  cmp f:st_T
  bcc :+
  lda #0
  rts
: sta f:st_t
  lda f:st_tt
  inc a
  sta f:st_tt
  jsr StFrame
  jmp @f

; ---- StLoad: A = the scene: its VRAM, CGRAM, registers and HDMA in a forced blank, frame 0 applied ----
StLoad:
  .a16
  .i16
  pha
  jsl ScreenOff
  pla
  pha
  asl
  asl
  asl
  asl
  asl
  asl
  clc
  adc #.loword(ST_HDR)
  sta p0
  lda #^ST_HDR
  sta p0+2
  ldy #0
: lda [p0],y
  tyx
  sta f:sy_h,x
  iny
  iny
  cpy #64
  bne :-
  lda #0
  ldx #STR+64-STR
: sta f:STR,x                ; the variables
  inx
  inx
  cpx #256
  bne :-
  pla
  sta f:st_sc
  lda #$FFFF
  sta f:st_shape
  sta f:st_lm
  lda f:sy_h
  sta f:st_T
  lda f:sy_h+30
  sta f:st_fl
  jsl HdmaInit
  lda #1
  sta f:st_on
  stz vq_n
  stz vq_bytes
  stz cg_n
  stz hd6_want
  stz hd6_show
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
  ; BG3 tiles, map; BG1 / BG2 tiles, BG2's map (the title: two halves), BG1's (both maps and the RAM copy): packed
  ; (tools/lz.js), unpacked into LZBUF and sent from there
  lda #VS_BG3
  ldx #4
  jsr StLzH
  lda #VS_M3
  ldx #9
  jsr StLzH
  phb
  ldx #.loword(LZBUF)+TT_HI*64
  ldy #.loword(st_r16)
  lda #63
  mvn #^LZBUF, #^st_r16
  plb
  lda #0
  ldx #12
  jsr StLzH
  ldx #17                    ; (BG2's map: 32 rows a screen; 64 wide: both screens, one after the other)
  jsr StLzU
  lda f:sy_h+30
  and #SF_FIN
  beq :+
  phy
  jsr StEndScore             ; (THE END: the score's digits on the ticket)
  ply
: lda #VS_M2
  ldx #.loword(LZBUF)
  jsl DmaVram
  ldx #21
  jsr StLzU
  lda #VS_M1A
  ldx #.loword(LZBUF)
  ldy #2048
  jsl DmaVram
  lda #VS_M1B
  ldx #.loword(LZBUF)
  ldy #2048
  jsl DmaVram
  phb
  ldx #.loword(LZBUF)
  ldy #.loword(sc_ref)
  lda #2047
  mvn #^LZBUF, #^sc_ref
  plb
  ; the frames, when the scene's are packed (ST_FZ, tools/story.js): into LZBUF, where its ST_FR entries point (last:
  ; the buffer is the scene's from here)
  lda f:st_sc
  sta t0
  asl
  adc t0
  tax
  lda f:ST_FZ+2,x
  and #$FF
  beq :+
  sta p0+2
  lda f:ST_FZ,x
  sta p0
  jsl LzUnpack
:
  ; the colours
  lda f:sy_h+26
  and #$FF
  sta t7
  lda f:sy_h+24
  tax
  lda #0
  ldy #512
  jsl DmaCgram
  ; the cars' tiles (OBJ 0, 1)
  lda f:st_fl
  and #SF_FERRIS
  beq :+
  lda #VS_OBJ
  ldx #60
  ldy #64
  jsr StDmaH
: ; the registers
  A8
  lda #$09
  sta BGMODE
  lda #(VS_M1A >> 8)
  sta BG1SC
  sta f:st_bg1sc
  lda f:sy_h+20
  cmp #64
  lda #(VS_M2 >> 8)
  bcc :+
  ora #1
: sta BG2SC
  lda #(VS_M3 >> 8)
  sta BG3SC
  stz BG12NBA
  lda #(VS_BG3 >> 12)
  sta BG34NBA
  lda #$03
  sta OBSEL
  lda #$17
  sta TM
  stz TS
  stz TMW
  lda #$20                   ; colour math (the beam) inside window 1 only
  sta WOBJSEL
  stz WOBJLOG
  lda #$10
  sta CGWSEL
  lda #$37
  sta CGADSUB
  stz BG3HOFS
  stz BG3HOFS
  stz BG3VOFS
  stz BG3VOFS
  lda f:sy_h+29              ; the backdrop's bank (indirect HDMA)
  sta $4347
  lda #<BG1HOFS              ; channel 1: BG1's scroll (the title's track band) / BG2's (THE END's ticket)
  sta $4311
  lda f:st_fl
  and #SF_FIN
  beq :+
  lda #<BG2HOFS
  sta $4311
: A16
  ; the scroll
  lda f:sy_h+36
  sta sh_bg1h
  lda f:sy_h+38
  sta sh_bg1v
  stz sh_bg2h
  stz sh_bg2v
  lda f:sy_h+49
  sta f:st_cx
  lda f:sy_h+51
  sta f:st_cy
  ; the backdrop's table in both sets: 2 × 112 lines, indirect
  ldx #0
  jsr StBack
  ldx #HDMA_SZ
  jsr StBack
  lda f:st_fl
  and #SF_TITLE|SF_FIN
  beq :+
  lda #(1<<HD_BG3)
: ora #(1<<HD_BACK)|(1<<HD_WIN)|(1<<HD_COL)
  sta f:st_res               ; (kept until the screen goes on)
  lda #4
  sta f:st_drc
  ; the text
  lda f:sy_h+42
  sta f:st_txt
  lda f:sy_h+44
  and #$FF
  sta f:st_txt+2
  beq :+
  lda f:st_txt
  sta p0
  lda f:st_txt+2
  sta p0+2
  lda [p0]
  and #$FF
  sta f:st_tot
: jsr StJa                  ; (Japanese: the panel's text made over)
  ; the title's HI-SCORE
  lda f:st_fl
  and #SF_TITLE
  beq :+
  jsr StHiScore
  jsr StLang
: ; the wheel
  lda f:st_fl
  and #SF_FERRIS
  beq :+
  jsr StWheelInit
: lda f:st_fl
  and #SF_FIN
  beq :+
  jsr StEndInit
: jsl OamClear
  ; frame 0, its uploads now
  jsr StFrame
  jsl VqFlush
  lda f:st_res
  sta hdma_on
  lda #0
  sta f:st_res
  rts

; the backdrop's indirect table at hd_back + X
StBack:
  .a16
  .i16
  A8
  lda #$80|112
  sta f:hd_back,x
  sta f:hd_back+3,x
  lda #0
  sta f:hd_back+6,x
  A16
  lda f:sy_h+27
  inc a
  sta f:hd_back+1,x
  clc
  adc #449
  sta f:hd_back+4,x
  rts

; A = VRAM word address, X = the header's offset of a 24-bit pointer, Y = bytes: DMA now (forced blank)
StDmaH:
  .a16
  .i16
  pha
  lda f:sy_h+2,x
  and #$FF
  sta t7
  lda f:sy_h,x
  tax
  pla
  jsl DmaVram
  rts
; X = the header's offset of a 24-bit pointer to a packed record: unpacked into LZBUF (Y = its length; the
; bank of LzBUF left in t7)
StLzU:
  .a16
  .i16
  lda f:sy_h,x
  sta p0
  lda f:sy_h+2,x
  and #$FF
  sta p0+2
  jsl LzUnpack
  lda #^LZBUF
  sta t7
  rts
; A = VRAM word address, X = the header's offset of a 24-bit pointer to a packed record: unpacked and sent whole
StLzH:
  .a16
  .i16
  pha
  jsr StLzU
  pla
  cpy #0
  beq :+
  ldx #.loword(LZBUF)
  jsl DmaVram
: rts
; A = an address in bank $7E, X = source low, Y = bytes, t7 = its bank: DMA to WRAM now
StDmaW:
  .a16
  .i16
  sta WMADDL
  A8
  lda #$7E&1
  sta WMADDH
  stz DMAP0
  lda #<WMDATA
  sta BBAD0
  lda t7
  sta A1B0
  A16
  stx A1T0L
  sty DAS0L
  A8
  lda #1
  sta MDMAEN
  A16
  rts

; the title's foot in the language (tools/story.js langPics: © and SELECT: the other language), rows 26-27; StLangSw:
; SELECT swaps the language (kept in the SRAM) and the foot (queued)
StLang:
  .a16
  .i16
  jsr StLangP
  jsl DmaVram
  rts
StLangSw:
  .a16
  .i16
  lda f:jp_lang
  eor #1
  sta f:jp_lang
  jsl SrLang
  SFX SFX_MOVE
  jsr StLangP
  pha
  lda #$80
  sta t6
  pla
  jsl VqPush
  rts
StLangP:
  .a16
  lda #^ST_LANGR
  sta t7
  lda f:jp_lang
  xba
  lsr                        ; × 128
  clc
  adc #.loword(ST_LANGR)
  tax
  ldy #128
  lda #VS_M3+26*32
  rts

; the title's HI-SCORE: row TT_HI of BG3's map with hi_score's digits from column 17 (no leading zeros)
StHiScore:
  .a16
  .i16
  ldx #62
: lda f:st_r16,x
  sta f:st_row,x
  dex
  dex
  bpl :-
  lda f:sy_h+58
  and #$FF
  sta p1+2
  lda f:sy_h+56
  sta p1
  ldx #17*2                  ; the column's byte
  ldy #7                     ; digit 7 (the highest) .. 0
  stz t2                     ; 1 once a digit is shown
@d: tya
  jsr StDigit
  sta t3
  bne @sh
  lda t2
  bne @sh
  cpy #6                     ; (6 digits at least: D.num)
  bcs @nx
@sh: lda #1
  sta t2
  lda t3
  asl
  phy
  tay
  lda [p1],y
  ply
  sta f:st_row,x
  inx
  inx
@nx: dey
  bpl @d
  lda #$7E
  sta t7
  ldx #.loword(st_row)
  ldy #64
  lda #VS_M3+TT_HI*32
  jsl DmaVram
  rts
; A = digit k (0 the lowest) of hi_score (BCD) → A, flags by it. Keeps Y.
StDigit:
  .a16
  phx
  pha
  and #3
  asl
  asl
  tax
  pla
  cmp #4
  lda hi_score
  bcc :+
  lda hi_score+2
: cpx #0
  beq :++
: lsr
  dex
  bne :-
: and #$0F
  plx
  cmp #0
  rts

; ---- StFrame: record st_t: the sprites' uploads, BG2's runs, the sprite list, the beam; the text, the wheel ----
StFrame:
  .a16
  .i16
  lda f:st_fl                ; the movie's frame: t (THE END: from END_L0 + 1 on, END_P frames round)
  and #SF_FIN
  beq @t
  lda f:st_t
  cmp #END_L0+1
  bcc @t1
  sec
  sbc #END_L0+1
  and #END_P-1
  clc
  adc #END_L0+1
  bra @t1
@t: lda f:st_t
@t1: clc
  adc f:sy_h+2
  sta t0
  asl
  adc t0
  tax
  lda f:ST_FR,x
  sta p0
  lda f:ST_FR+2,x
  and #$FF
  sta p0+2
  sta t7
  lda #$80
  sta t6
  ; the header
  lda [p0]
  and #$FF
  sta t2                     ; ups
  ldy #1
  lda [p0],y
  and #$FF
  sta t3                     ; runs
  iny
  lda [p0],y
  and #$FF
  sta f:st_nobj
  ldy #4
  lda [p0],y
  sta f:st_shape
  ldy #6
  lda [p0],y
  and #$FF
  sta f:st_m
  ldy #7
  lda [p0],y
  sta f:st_lx
  ldy #9
  lda [p0],y
  sta f:st_ly
  ldy #11
  ; the ups: slot (1-127), the piece (24-bit): its top half to the slot's tile, its bottom half 16 tiles on
@up: lda t2
  beq @run
  lda vq_n                   ; (frame 0, in the forced blank: its many pieces sent as the queue fills)
  cmp #VQ_MAX-4
  bcc :+
  phy
  jsl VqFlush
  ply
:   lda [p0],y
  and #$FF
  sta t0
  and #7
  asl
  sta t1
  lda t0
  and #$78
  asl
  asl
  ora t1                     ; the tile: (k >> 3) × 32 + (k & 7) × 2
  asl
  asl
  asl
  asl
  ora #VS_OBJ
  sta t1                     ; its VRAM word
  iny
  lda [p0],y
  sta t4
  iny
  lda [p0],y
  and #$FF00
  xba
  sta t7
  iny
  iny
  phy
  lda t1
  ldx t4
  ldy #64
  jsl VqPush
  lda t4
  clc
  adc #64
  tax
  lda t1
  clc
  adc #16*16
  ldy #64
  jsl VqPush
  ply
  lda p0+2
  sta t7
  dec t2
  bra @up
  ; BG2's runs (from the record itself)
@run: lda t3
  beq @obj
  lda [p0],y
  sta t1                     ; the cell
  iny
  iny
  lda [p0],y
  and #$FF
  asl
  sta t4                     ; bytes
  iny
  tya
  clc
  adc p0
  tax
  phy
  lda t1
  clc
  adc #VS_M2
  ldy t4
  jsl VqPush
  pla
  clc
  adc t4
  tay
  dec t3
  bra @run
@obj: ; the sprites as runs against the last frame's list
  ldx #0                     ; the list's byte
  stz t2                     ; its sprite
@ol: lda t2
  cmp f:st_nobj
  bcs @od
  lda [p0],y
  iny
  and #$FF
  bit #$80
  beq @new
  and #$7F
  sta t0
  clc
  adc t2
  sta t2
  lda t0
  asl
  asl
  adc t0
  sta t0
  txa
  clc
  adc t0
  tax
  bra @ol
@new: sta t0
  clc
  adc t2
  sta t2
@nl: lda [p0],y
  sta f:st_obj,x
  iny
  iny
  lda [p0],y
  sta f:st_obj+2,x
  iny
  lda [p0],y
  sta f:st_obj+3,x
  iny
  iny
  inx
  inx
  inx
  inx
  inx
  dec t0
  bne @nl
  bra @ol
@od:
  ; the text, the title's lines, the wheel, the scroll
  lda f:st_fl
  and #SF_OPEN|SF_END
  beq :+
  jsr StText
: lda f:st_fl
  and #SF_TITLE
  beq :+
  jsr StTitle
: lda f:st_t
  bne :+
  rts
: lda f:st_fl
  and #SF_DRIFT
  beq @nd
  lda f:st_drc               ; the park: ⌊(t + 4) / 10⌋
  inc a
  cmp #10
  bcc :+
  lda f:st_dr
  inc a
  sta f:st_dr
  lda #0
: sta f:st_drc
  lda f:sy_h+36
  clc
  adc f:st_dr
  sta sh_bg1h
  lda f:sy_h+49
  sec
  sbc f:st_dr
  sta f:st_cx
@nd: lda f:st_fl
  and #SF_FERRIS
  beq :+
  jsr StWheel
: lda f:st_fl
  and #SF_FIN
  beq :+
  jsr StEndStep
: rts

; the text: letters up to ⌊tt / 2⌋ (each its cells' new entries, from ROM)
StText:
  .a16
  .i16
  lda f:st_txt
  sta p1
  lda f:st_txt+2
  sta p1+2
  sta t7
  lda #$80
  sta t6
  lda f:st_tt
  lsr
  cmp f:st_tot
  bcc :+
  lda f:st_tot
: sta t5
@k: lda f:st_tk
  cmp t5
  bcc :+
  rts
: inc a
  sta f:st_tk
  dec a
  asl
  clc
  adc #513
  tay
  lda [p1],y
  tay                        ; the step's offset
  lda [p1],y
  and #$FF
  sta t4
  iny
@c: lda t4
  beq @k
  lda [p1],y
  and #$FF
  clc
  adc #VS_BOX
  sta t3
  iny
  tya
  clc
  adc p1
  tax
  iny
  iny
  phy
  lda t3
  ldy #2
  jsl VqPush
  ply
  dec t4
  bra @c
; ---- StJa (StLoad, forced blank): in Japanese, the panel's text record made in RAM from its lines (header +53:
; 3 lines of glyph codes, tools/story.js; +40 the BG3 slot its tiles start at): the box's map as loaded (no text) with
; the lines on rows 0-1, 2-3, 4-5 from column 1 (palette 0 the first line, 1 the others; the dots 2 on the box's 1),
; a step a letter and an empty one after every second (the browser's 3 frames a letter: StText's 2 a step).
JR = JPW                     ; the record (≤ 1.6 KB)
JT = JPW+2048                ; a line's tiles (≤ 30 units × 32)
StJa:
  .a16
  .i16
  lda f:jp_lang
  bne :+
@no: rts
: lda f:st_txt+2
  beq @no
  lda f:sy_h+55
  and #$FF
  beq @no
  sta f:jp_t7
  sta p0+2
  lda f:sy_h+53
  sta f:jp_t6
  sta p0
  ; the letters
  ldy #0
  ldx #0
  lda #3
  sta t0
@cl: lda [p0],y
  iny
  and #$FF
  beq :+
  inx
  bra @cl
: dec t0
  bne @cl
  stx t1
  txa
  lsr
  clc
  adc t1
  sta f:jp_t0                ; the steps
  A8
  sta f:JR
  A16
  asl
  clc
  adc #513
  sta f:jp_t1                ; the next step's offset
  ; the box as loaded
  A8
  lda #$80
  sta VMAIN
  A16
  lda #VS_BOX
  sta VMADDL
  lda $2139                  ; (the prefetch)
  ldx #0
: lda $2139
  sta f:JR+1,x
  inx
  inx
  cpx #512
  bne :-
  lda f:sy_h+40
  sta f:jp_t2                ; the slot
  lda #0
  sta f:jp_t3                ; the step
  sta f:jp_t4                ; the line
  sta f:jp_t8                ; the letters
@line: ; its tiles
  lda #2
  sta f:jp_bpp
  sta f:jp_fg
  lda #1
  sta f:jp_bg
  lda #.loword(JT)
  sta p1
  lda #^JT
  sta p1+2
  lda f:jp_t6
  sta p0
  lda f:jp_t7
  sta p0+2
  jsl JpLine
  ; the first line's top tiles run along the box's top edge (the box's row 0: its dot row 0, colour 2): put it back
  pha
  lda f:jp_t4
  bne @nb
  lda 1,s
  asl
  asl
  asl
  asl
  asl
  tax
@bl: txa
  sec
  sbc #32
  bcc @nb
  tax
  lda #$FF00                 ; (row 0: plane 0 off, plane 1 on)
  sta f:JT,x
  bra @bl
@nb: pla
  asl
  asl
  asl
  asl
  asl
  tay                        ; bytes
  lda f:jp_t2
  asl
  asl
  asl
  clc
  adc #VS_BG3
  ldx #.loword(JT)
  lda #^JT
  sta t7
  lda f:jp_t2
  asl
  asl
  asl
  clc
  adc #VS_BG3
  jsl DmaVram
  ; its letters: their cells, steps
  lda f:jp_t4
  asl
  asl
  asl
  asl
  asl
  asl                        ; (row 2 × line) × 32 + column 1 (rows 6-7: START = SKIP)
  clc
  adc #1
  sta f:jp_t5                ; the top cell
  lda f:jp_t4
  beq :+
  lda #$2400                 ; (priority, palette 1)
  bra :++
: lda #$2000
: sta t2
  ldy #0
@ch: lda [p0],y
  and #$FF
  bne :+
  jmp @eol
: phy
  ldx #1                     ; units
  cmp #JP_FULL0
  bcc :+
  inx
: stx t3
  ; the step: its offset in the table, n = 2 × units
  jsr StJaStep
  lda t3
  asl
  A8
  sta f:JR,x
  A16
  inx
@u: lda f:jp_t5
  sta t5
  lda f:jp_t2
  ora t2
  sta t4
  jsr StJaPut                ; its top
  lda t5
  clc
  adc #32
  sta t5
  inc t4
  jsr StJaPut                ; its bottom
  lda f:jp_t2
  inc a
  inc a
  sta f:jp_t2
  lda f:jp_t5
  inc a
  sta f:jp_t5
  dec t3
  bne @u
  txa
  sta f:jp_t1
  ; every second letter an empty step after it
  lda f:jp_t8
  inc a
  sta f:jp_t8
  lsr
  bcs :+
  jsr StJaStep
  lda #0
  A8
  sta f:JR,x
  A16
  inx
  txa
  sta f:jp_t1
: ply
  iny
  jmp @ch
@eol: iny
  tya
  clc
  adc f:jp_t6
  sta f:jp_t6
  lda f:jp_t4
  inc a
  sta f:jp_t4
  cmp #3
  beq :+
  jmp @line
: ; the record is the text now
  lda #.loword(JR)
  sta f:st_txt
  lda #^JR
  sta f:st_txt+2
  lda f:jp_t0
  sta f:st_tot
  rts
; the next step: its offset into the table → X = it
StJaStep:
  .a16
  lda f:jp_t3
  asl
  tax
  lda f:jp_t1
  sta f:JR+513,x
  lda f:jp_t3
  inc a
  sta f:jp_t3
  lda f:jp_t1
  tax
  rts
; a cell of the step at X: t5 the cell, t4 the entry (and into the box when all is typed); X on
StJaPut:
  .a16
  lda t5
  A8
  sta f:JR,x
  A16
  inx
  lda t4
  sta f:JR,x
  inx
  inx
  phx
  lda t5
  asl
  tax
  lda t4
  sta f:JR+1,x
  plx
  rts

; A while typing: the box as it is when all is typed (512 bytes), the clock at full
StTextAll:
  .a16
  .i16
  lda f:sy_h+45
  sta f:st_tt
  lda f:st_tot
  sta f:st_tk
  lda f:st_txt+2
  sta t7
  lda #$80
  sta t6
  lda f:st_txt
  inc a
  tax
  lda #VS_BOX
  ldy #512
  jsl VqPush
  rts

; the title: PUSH START blinks (t >> 5 even: shown), the mid scrolls 0.3 px a frame, the track 1.6
StTitle:
  .a16
  .i16
  lda f:st_t
  beq @mv
  and #31
  bne @mv
  lda f:sy_h+55
  and #$FF
  sta t7
  lda #$80
  sta t6
  lda f:st_t
  and #32
  eor #32
  asl
  clc
  adc f:sy_h+53
  tax
  lda #VS_M3+TT_START*32
  ldy #64
  jsl VqPush
@mv: lda f:st_t
  beq @z
  lda f:st_q3r
  clc
  adc #3
  cmp #10
  bcc :+
  sbc #10
  pha
  lda f:st_q3
  inc a
  sta f:st_q3
  pla
: sta f:st_q3r
  lda f:st_q8r
  clc
  adc #8
: cmp #5
  bcc :+
  sbc #5
  pha
  lda f:st_q8
  inc a
  sta f:st_q8
  pla
  bra :-
: sta f:st_q8r
@z: lda f:st_q3
  sta sh_bg2h
  rts

; ---- the wheel ----
; StWheelInit (forced blank): its set, the step at fbase, that step made into bank 0 and both maps, the next started
StWheelInit:
  .a16
  .i16
  lda f:sy_h+32
  and #$FF
  sta t0
  asl
  adc t0
  tax
  lda f:ST_FS,x
  sta f:st_wt
  sta p1
  lda f:ST_FS+2,x
  and #$FF
  sta f:st_wt+2
  sta p1+2
  lda [p1]
  sta f:st_nd
  ldy #2
  lda [p1],y
  sta f:st_mu
  ldy #4
  lda [p1],y
  sta f:st_wc
  ldy #6
  lda [p1],y
  and #$FF
  sta f:st_wc+2
  ldy #7
  lda [p1],y
  and #$FF
  sta f:st_r0
  iny
  lda [p1],y
  and #$FF
  sta f:st_r1
  lda f:sy_h+33
  sta f:st_df
  ; the step at fbase: ⌊f × 32 / 377⌋ mod 32, the spokes turned
  lda f:sy_h+47
  sta f:st_wf
  tax
  lda #0
  sta f:st_wa
  sta f:st_ws
  sta f:st_wP
@f: cpx #0
  beq @fd
  lda f:st_wa
  clc
  adc #ST_FN
  cmp #ST_PER
  bcc :+
  sbc #ST_PER
  sta f:st_wa
  jsr StStep
  bra :++
: sta f:st_wa
: dex
  bra @f
@fd: ; made now, into bank 0 and both maps
  lda #0
  sta f:st_wb
  lda f:st_df
  sta f:st_bk
  lda f:st_ws
  jsr StWEnt
  lda f:st_ws
  jsr StWTab
  ldy #2
  lda [p1],y
  and #$FF
  sta t7
  ldy #3
  lda [p1],y
  asl
  asl
  asl
  asl
  asl
  beq @ne
  pha
  lda [p1]
  tax
  ply
  lda f:st_bk
  asl
  asl
  asl
  asl
  jsl DmaVram
@ne: ldy #8
  lda [p1],y
  asl
  asl
  asl
  asl
  asl
  beq :+
  pha
  ldy #7
  lda [p1],y
  and #$FF
  sta t7
  ldy #3
  lda [p1],y
  clc
  adc f:st_bk
  asl
  asl
  asl
  asl
  sta t0
  ldy #5
  lda [p1],y
  tax
  ply
  lda t0
  jsl DmaVram
: lda #$7E
  sta t7
  ldx #.loword(sc_ref)
  ldy #2048
  lda #VS_M1A
  jsl DmaVram
  ldx #.loword(sc_ref)
  ldy #2048
  lda #VS_M1B
  jsl DmaVram
  lda #1
  sta f:st_wp
  rts
; the next step (st_ws + 1 mod 32; a spoke more at 0)
StStep:
  .a16
  lda f:st_ws
  inc a
  and #ST_FN-1
  sta f:st_ws
  bne :+
  lda f:st_wP
  inc a
  sta f:st_wP
: rts
; A = a step → p1 its 13 bytes in the set's table. Keeps X.
StWTab:
  .a16
  .i16
  sta t0
  asl
  asl
  asl
  asl
  sec
  sbc t0
  sbc t0
  sbc t0                     ; × 13
  clc
  adc #10
  adc f:st_wt
  sta p1
  lda f:st_wt+2
  sta p1+2
  rts
; A = a step: its entries into sc_ref (BG1's map in RAM) for the bank at st_bk
StWEnt:
  .a16
  .i16
  jsr StWTab
  ldy #10
  lda [p1],y
  sta p2
  ldy #12
  lda [p1],y
  and #$FF
  sta p2+2
  lda f:st_wc
  sta p1
  lda f:st_wc+2
  sta p1+2
  lda f:st_bk
  dec a
  sta t1
  lda f:st_nd
  asl
  sta t2
  ldy #0
@e: lda [p2],y
  beq :+
  clc
  adc t1
: sta t0
  lda [p1],y
  asl
  tax
  lda t0
  sta f:sc_ref,x
  iny
  iny
  cpy t2
  bne @e
  rts

; StWheel (a frame): the turn, a step shown when it is due and made; the next made a part a frame; the cars
StWheel:
  .a16
  .i16
  lda f:st_wf
  inc a
  sta f:st_wf
  lda f:st_wa
  clc
  adc #ST_FN
  cmp #ST_PER
  bcc :+
  sbc #ST_PER
  pha
  lda f:st_wn
  inc a
  sta f:st_wn
  pla
: sta f:st_wa
  lda f:st_wn
  beq @mk
  lda f:st_wp
  bne @mk
  ; shown: the bank and the map made
  lda f:st_wn
  dec a
  sta f:st_wn
  jsr StStep
  lda f:st_wb
  eor #1
  sta f:st_wb
  beq :+
  lda #(VS_M1B >> 8)
  bra :++
: lda #(VS_M1A >> 8)
: sta f:st_bg1sc
  lda #1
  sta f:st_wp
  jmp StCars
@mk: lda f:st_wp
  asl
  tax
  jmp (.loword(@j),x)
@j: .word .loword(StCars), .loword(@p1), .loword(@p2), .loword(@p3), .loword(@p4)
@p1: ; the entries, into the bank not shown
  lda f:st_wb
  beq :+
  lda #0
  bra :++
: lda f:st_mu
: clc
  adc f:st_df
  sta f:st_bk
  lda f:st_ws
  inc a
  and #ST_FN-1
  jsr StWEnt
  lda #0
  sta f:st_wo
  lda #2
  sta f:st_wp
  jmp StCars
@p2: ; its tiles, ≤ 1 KB a frame
  ldy #0
  jsr StWChunk
  bcc :+
  lda #3
  sta f:st_wp
: jmp StCars
@p3: ldy #5
  jsr StWChunk
  bcc :+
  lda #4
  sta f:st_wp
: jmp StCars
@p4: ; the map's rows of moving cells
  lda #$7E
  sta t7
  lda #$80
  sta t6
  lda f:st_r0
  xba
  lsr
  lsr                        ; × 64
  clc
  adc #.loword(sc_ref)
  tax
  lda f:st_r1
  sec
  sbc f:st_r0
  inc a
  xba
  lsr
  lsr
  tay
  lda f:st_r0
  asl
  asl
  asl
  asl
  asl
  sta t0
  lda f:st_wb
  bne :+
  lda #VS_M1B
  bra :++
: lda #VS_M1A
: clc
  adc t0
  jsl VqPush
  lda #0
  sta f:st_wp
  jmp StCars
; Y = 0 the step's tiles, 5 its extra tiles: the next ≤ 1024 bytes → carry set when all are sent
StWChunk:
  .a16
  .i16
  sty t5
  lda f:st_ws
  inc a
  and #ST_FN-1
  jsr StWTab
  ldy t5
  lda [p1],y
  sta t3                     ; the source
  iny
  iny
  lda [p1],y
  and #$FF
  sta t7
  iny
  lda [p1],y                 ; the count
  asl
  asl
  asl
  asl
  asl
  sta t2                     ; bytes
  lda f:st_bk
  sta t4                     ; the first tile: the bank's, + the step's own count for the extra
  lda t5
  beq :+
  ldy #3
  lda [p1],y
  clc
  adc t4
  sta t4
: lda t2
  sec
  sbc f:st_wo
  beq @done
  bcc @done
  cmp #1025
  bcc :+
  lda #1024
: sta t1
  lda #$80
  sta t6
  lda t4
  asl
  asl
  asl
  asl
  sta t0
  lda f:st_wo
  lsr
  clc
  adc t0
  pha
  lda t3
  clc
  adc f:st_wo
  tax
  ldy t1
  pla
  jsl VqPush
  lda f:st_wo
  clc
  adc t1
  sta f:st_wo
  cmp t2
  bcs @done
  clc
  rts
@done: lda #0
  sta f:st_wo
  sec
  rts

; the cars: OAM's last ten (see StDraw), from the step shown
StCars:
  rts

; ---- StDraw: the frame's OAM, HDMA (the title's band, the beam) ----
StDraw:
  .a16
  .i16
  phb
  pea $7E7E
  plb
  plb
  ; the movie's sprites (16×16)
  ldx #0
: stz st_hib,x
  inx
  inx
  cpx #32
  bne :-
  ldx #0                     ; st_obj's byte
  ldy #0                     ; OAM's byte
  stz t2                     ; the sprite
@s: lda t2
  cmp st_nobj
  bcs @sd
  lda st_obj,x
  A8
  sta oam,y
  A16
  xba
  and #1
  ora #2
  sta t0
  lda st_obj+2,x             ; y, tile low
  A8
  sta oam+1,y
  A16
  lda st_obj+3,x
  sta oam+2,y
  jsr @hi
  inx
  inx
  inx
  inx
  inx
  iny
  iny
  iny
  iny
  inc t2
  bra @s
@sd: ; the cars (8×8)
  lda st_fl
  and #SF_FERRIS
  bne :+
  jmp @off
: lda st_wP
  sta t5
  lda st_ws
  asl
  sta t3
  asl
  asl
  adc t3                     ; × 10
  asl                        ; × 2 bytes
  sta t3
  lda st_wf
  lsr
  lsr
  lsr
  lsr
  lsr
  sta t6                     ; frame >> 5
  stz t4                     ; the slot m
@c: phx
  ldx t3
  lda f:ST_GON,x
  plx
  pha
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc st_cx
  sta t0                     ; x
  pla
  xba
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc st_cy
  sta t1                     ; y
  ; lit: (k + frame >> 5) % 3 = 0, k = (m − spokes) mod 10
  stz t7
  lda st_fl
  and #SF_LIT
  beq @dk
  lda t4
  sec
  sbc t5
: bpl :+
  clc
  adc #10
  bra :-
: clc
  adc t6
: cmp #3
  bcc :+
  sbc #3
  bra :-
: cmp #0
  bne @dk
  inc t7
@dk: lda t1
  cmp #224
  bcc :+
  cmp #$FFF8
  bcs :+
  lda #240
: A8
  sta oam+1,y
  lda t0
  sta oam,y
  lda t7
  sta oam+2,y
  lda sy_h+59
  asl
  ora #$20
  sta oam+3,y
  A16
  lda t0
  xba
  and #1
  sta t0
  jsr @hi
  iny
  iny
  iny
  iny
  inc t2
  inc t3
  inc t3
  inc t4
  lda t4
  cmp #10
  beq @off
  jmp @c
@off: ; (THE END: the fireworks) the rest off screen
  lda st_fl
  and #SF_FIN
  beq @of2
  jsr StFwOam
@of2: cpy #512
  bcs @hd
  lda #$F000
  sta oam,y
  iny
  iny
  iny
  iny
  bra @of2
@hd: ldx #0
: lda st_hib,x
  sta oam+512,x
  inx
  inx
  cpx #32
  bne :-
  plb
  ; THE END: BG2 on the lines 186-217 scrolled to the ticket (its rows 224-255, x by st_tkx)
  lda f:st_fl
  and #SF_FIN
  beq @nf
  ldx hd_set
  A8
  lda #127
  sta f:hd_bg3,x
  lda #59
  sta f:hd_bg3+5,x
  lda #32
  sta f:hd_bg3+10,x
  lda #1
  sta f:hd_bg3+15,x
  lda #0
  sta f:hd_bg3+20,x
  A16
  lda #0
  sta f:hd_bg3+1,x
  sta f:hd_bg3+3,x
  sta f:hd_bg3+6,x
  sta f:hd_bg3+8,x
  sta f:hd_bg3+16,x
  sta f:hd_bg3+18,x
  lda f:st_tkx
  eor #$FFFF
  inc a
  and #511
  sta f:hd_bg3+11,x
  lda #224-186
  sta f:hd_bg3+13,x
  bra @bm
@nf: ; the title's band: BG1 scrolled to the track's strip on the lines 192-207
  lda f:st_fl
  and #SF_TITLE
  beq @bm
  ldx hd_set
  A8
  lda #127
  sta f:hd_bg3,x
  lda #65
  sta f:hd_bg3+5,x
  lda #16
  sta f:hd_bg3+10,x
  sta f:hd_bg3+15,x
  lda #0
  sta f:hd_bg3+20,x
  A16
  lda f:sy_h+36
  sta f:hd_bg3+1,x
  sta f:hd_bg3+6,x
  sta f:hd_bg3+16,x
  lda f:sy_h+38
  sta f:hd_bg3+3,x
  sta f:hd_bg3+8,x
  lda #32
  sta f:hd_bg3+13,x
  sta f:hd_bg3+18,x
  lda f:st_q8
  clc
  adc #32
  and #255
  sta f:hd_bg3+11,x
@bm: jsl BeamBuild
  rts
; OAM's high bits: t0 (bit 0 x's ninth, bit 1 large) for sprite t2 (DB $7E)
@hi: lda t2
  lsr
  lsr
  sta t1
  lda t2
  and #3
  beq @h0
  phx
  tax
  lda t0
: asl
  asl
  dex
  bne :-
  plx
  sta t0
@h0: phx
  ldx t1
  A8
  lda st_hib,x
  ora t0
  sta st_hib,x
  A16
  plx
  rts

; ==== THE END (SF_FIN; claude/sfc-ghost-spec.md §19): the score on the ticket, the ticket's slide, the sign's bulbs
; (their colours) and sweep (its letters' cells), the fireworks (sprites from ST_FW_*: the ROM's own) ====

; the score's digits (BCD: 6 at least, no leading zeros past those) into the unpacked BG2 map (LZBUF): row 30, from
; column 15 (the ticket's x 120)
StEndScore:
  .a16
  .i16
  ldx #(30*32+15)*2
  ldy #7
  stz t2
@d: tya
  jsr StDigitS
  sta t3
  bne @sh
  lda t2
  bne @sh
  cpy #6
  bcs @nx
@sh: lda #1
  sta t2
  lda t3
  asl
  phx
  tax
  lda f:ST_END_DIG,x
  plx
  sta f:LZBUF,x
  inx
  inx
@nx: dey
  bpl @d
  rts
; A = digit k (0 the lowest) of score (BCD) → A, flags by it. Keeps Y.
StDigitS:
  .a16
  phx
  pha
  and #3
  asl
  asl
  tax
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

; the scene's start (forced blank, its VRAM and CGRAM loaded): the colours' copy, the rocket's tile, the bursts
StEndInit:
  .a16
  .i16
  lda f:sy_h+24
  sta p0
  lda f:sy_h+26
  and #$FF
  sta p0+2
  ldy #64
  ldx #0
: lda [p0],y
  sta f:st_cgc,x
  iny
  iny
  inx
  inx
  cpx #192
  bne :-
  lda #99
  sta f:st_swi
  lda f:ST_END_TKX
  sta f:st_tkx
  lda #^ST_FW_ROCK
  sta t7
  lda #VS_OBJ+16*16
  ldx #.loword(ST_FW_ROCK)
  ldy #32
  jsl DmaVram
  lda #.loword(ST_FW_IN)
  sta p1
  lda #^ST_FW_IN
  sta p1+2
  ldx #0
  ldy #0
  stz t5
@b: lda [p1],y
  sta f:st_fw+FW_PER,x
  iny
  iny
  lda [p1],y
  dec a                      ; (StFwStep steps it to t 0's)
  sta f:st_fw+FW_PH,x
  iny
  iny
  lda [p1],y
  sta f:st_fw+FW_RX,x
  iny
  iny
  lda [p1],y
  sta f:st_fw+FW_RY,x
  iny
  iny
  lda [p1],y
  sta f:st_fw+FW_COL,x
  iny
  iny
  lda #0
  sta f:st_fw+FW_LK,x
  sta f:st_fw+FW_LK+1,x
  lda #$FFFF
  sta f:st_fw+FW_WANT,x      ; (and the drop: set before shown)
  sta f:st_fw+FW_WANT+1,x    ; (the loaded look: none)
  phx
  phy
  jsr StFwCol
  ply
  plx
  txa
  clc
  adc #16
  tax
  inc t5
  lda t5
  cmp #5
  bne @b
  jmp StFwStep               ; (t 0's looks)

; burst t5 (st_fw + X): its colour → its palette's colour 1 (CGRAM 128 + (3 + b) × 16 + 1), queued
StFwCol:
  .a16
  .i16
  lda f:st_fw+FW_COL,x
  asl
  clc
  adc #.loword(ST_FW_COL)
  tax
  lda #^ST_FW_COL
  sta t7
  lda t5
  asl
  asl
  asl
  asl
  clc
  adc #128+3*16+1
  ldy #2
  jsl CgPush
  rts

; a frame (t ≥ 1)
StEndStep:
  .a16
  .i16
  lda #$80
  sta t6
  ; the ticket: game.js tx = 62 + (1 − K.back(K.k(t, 60, 76))) × 260 (ST_END_TKX: on screen, t 60-76)
  lda f:st_t
  cmp #77
  bcs @t76
  sec
  sbc #60
  bcc @tk
  asl
  tax
  lda f:ST_END_TKX,x
  sta f:st_tkx
  bra @tk
@t76: lda f:ST_END_TKX+32
  sta f:st_tkx
@tk: ; the sign's bulbs: each 4 frames the chase's phase (t >> 2) mod 3 → their colours, sent again
  lda f:st_t
  and #3
  bne @nb
  lda f:st_t
  lsr
  lsr
: cmp #3
  bcc :+
  sbc #3
  bra :-
: asl
  sta t0
  asl
  adc t0
  asl                        ; × 12 bytes
  clc
  adc #1+ST_END_BULBN*2
  sta t0                     ; the phase's colours in ST_END_BULB
  ldy #0
@bl: cpy #ST_END_BULBN*2
  bcs @bs
  tyx
  lda f:ST_END_BULB+2,x      ; kind (high byte: next entry's address: masked)
  and #$FF
  asl
  clc
  adc t0
  tax
  lda f:ST_END_BULB,x
  sta t1
  tyx
  lda f:ST_END_BULB+1,x      ; CGRAM index
  and #$FF
  sec
  sbc #32
  asl
  tax
  lda t1
  sta f:st_cgc,x
  iny
  iny
  bra @bl
@bs: lda #$7E
  sta t7
  lda #ST_END_CG0
  ldx #.loword(st_cgc)+(ST_END_CG0-32)*2
  ldy #(ST_END_CG1-ST_END_CG0+1)*2
  jsl CgPush
@nb: ; the sign's sweep (game.js bulbSign: letter ((t − 50) / 3) mod 17 hot, from t 51)
  lda f:st_t
  cmp #51
  bcc @fw
  bne @s1
  lda #0
  sta f:st_swi
  lda #2
  sta f:st_swc
  lda #0
  jsr StSwHot
  bra @fw
@s1: lda f:st_swc
  dec a
  sta f:st_swc
  bne @fw
  lda #3
  sta f:st_swc
  lda f:st_swi
  jsr StSwRest
  lda f:st_swi
  inc a
  cmp #17
  bcc :+
  lda #0
: sta f:st_swi
  jsr StSwHot
@fw: jmp StFwStep

; A = the sweep's letter (≥ 7: none): its cells hot (StSwHot) or at rest (StSwRest), queued run by run
StSwRest:
  .a16
  ldx #1
  bra StSwSet
StSwHot:
  .a16
  ldx #0
StSwSet:
  .a16
  .i16
  cmp #7
  bcc :+
  rts
: stx t5                     ; 0 hot, 1 at rest
  asl
  tax
  lda f:ST_END_SW,x
  clc
  adc #.loword(ST_END_SW)
  sta p1
  lda #^ST_END_SW
  sta p1+2
  sta t7
  lda [p1]
  and #$FF
  sta t3                     ; runs
  ldy #1
@r: lda t3
  beq @e
  lda [p1],y
  sta t1                     ; the cell
  iny
  iny
  lda [p1],y
  and #$FF
  asl
  sta t2                     ; bytes
  iny
  tya
  ldx t5
  beq :+
  clc
  adc t2                     ; (at rest: after the hot ones)
: clc
  adc p1
  tax
  phy
  lda t1
  clc
  adc #VS_M2
  ldy t2
  jsl VqPush
  pla
  clc
  adc t2
  adc t2
  tay
  dec t3
  bra @r
@e: rts

; the fireworks a frame (game.js drawTheEnd: per = 70 + 9i, ph = (t + 23i) mod per, a new place and colour each round);
; a look not yet in its slots is sent (2 bursts a frame at most: the others show their last one more frame)
StFwStep:
  .a16
  .i16
  lda #0
  sta f:st_fwu
  ldx #0
  stz t5
@b: lda f:st_fw+FW_PH,x
  inc a
  cmp f:st_fw+FW_PER,x
  bcc @same
  lda f:st_fw+FW_RX,x
  clc
  adc #113
  cmp #272
  bcc :+
  sbc #272
: sta f:st_fw+FW_RX,x
  lda f:st_fw+FW_RY,x
  clc
  adc #41
  cmp #80
  bcc :+
  sbc #80
: sta f:st_fw+FW_RY,x
  lda f:st_fw+FW_COL,x
  inc a
  cmp #5
  bcc :+
  lda #0
: sta f:st_fw+FW_COL,x
  phx
  jsr StFwCol
  plx
  lda #0
@same: sta f:st_fw+FW_PH,x
  cmp #12
  bcs @lk
  A8                         ; (the rocket: no look)
  lda #$FF
  sta f:st_fw+FW_WANT,x
  A16
  jmp @nx
@lk: sec
  sbc #12
  asl
  sta t0
  lda t5                     ; the burst's table: ST_FW_B + 3b
  asl
  adc t5
  phx
  tax
  lda f:ST_FW_B,x
  sta p1
  lda f:ST_FW_B+2,x
  and #$FF
  sta p1+2
  plx
  ldy t0
  lda [p1],y                 ; look | blink << 7, the drop
  A8
  sta f:st_fw+FW_WANT,x
  xba
  sta f:st_fw+FW_DROP,x
  lda f:st_fw+FW_WANT,x
  and #$7F
  cmp f:st_fw+FW_WANT+2,x    ; (FW_WANT + 2 = 15: the loaded look)
  A16
  bne :+
  jmp @nx
: lda f:st_fwu
  cmp #2
  bcc :+
  jmp @nx
: inc a
  sta f:st_fwu
  ; send the look: its record ST_FW_ST[look] → the burst's slots 108 + 4b + j
  lda f:st_fw+FW_WANT,x
  and #$7F
  A8
  sta f:st_fw+FW_WANT+2,x
  A16
  sta t0
  asl
  adc t0
  phx
  tax
  lda f:ST_FW_ST,x
  sta p1
  lda f:ST_FW_ST+2,x
  and #$FF
  sta p1+2
  plx
  lda p1
  sta f:st_fw+FW_LK,x
  A8
  lda p1+2
  sta f:st_fw+FW_LK+2,x
  A16
  phx
  lda [p1]
  and #$FF
  sta t3                     ; pieces
  lda t5
  asl
  asl
  clc
  adc #FW_SLOT0
  sta t4                     ; the slot
  ldy #3
@pc: lda t3
  beq @pd
  lda [p1],y                 ; the piece (24-bit)
  sta t2
  iny
  lda [p1],y
  xba
  and #$FF
  sta t7
  iny
  iny
  iny
  iny                        ; (the next piece's at + 5)
  phy
  lda t4                     ; its tile: (k >> 3) × 32 + (k & 7) × 2 → VRAM word
  and #7
  asl
  sta t1
  lda t4
  and #$78
  asl
  asl
  ora t1
  asl
  asl
  asl
  asl
  ora #VS_OBJ
  sta t1
  ldx t2
  ldy #64
  jsl VqPush
  lda t2
  clc
  adc #64
  tax
  lda t1
  clc
  adc #16*16
  ldy #64
  jsl VqPush
  ply
  inc t4
  dec t3
  bra @pc
@pd: plx
@nx: txa
  clc
  adc #16
  tax
  inc t5
  lda t5
  cmp #5
  beq :+
  jmp @b
: rts

; (StDraw, DB $7E: Y OAM's byte, t2 the sprite) the fireworks' sprites: per burst its rocket or its look's pieces, each
; 4 times flipped about the centre (its row and column 0 shared), at x = rx − 8, y = ry + 14 + the drop
StFwOam:
  .a16
  .i16
  ldx #0
  stz t5
@b: lda f:st_fw+FW_RX,x
  sec
  sbc #8
  sta f:st_fx
  lda f:st_fw+FW_RY,x
  clc
  adc #14
  sta f:st_fy
  lda f:st_fw+FW_WANT,x
  and #$FF
  cmp #$FF
  bne @lk
  lda f:st_fw+FW_PH,x        ; the rocket: (x, y + (12 − ph) × 4), 8 × 8, tile 16
  sta t0
  lda #12
  sec
  sbc t0
  asl
  asl
  clc
  adc f:st_fy
  sta t1
  lda #16
  sta t3
  stz t4
  stz t0
  phx
  lda f:st_fx
  jsr StFwPut
  plx
  jmp @nx
@lk: bit #$80                 ; (hidden on odd frames)
  beq :+
  lda f:st_t
  lsr
  bcc :+
  jmp @nx
: lda f:st_fw+FW_LK+2,x
  and #$FF
  bne :+
  jmp @nx
: sta p2+2
  lda f:st_fw+FW_LK,x
  sta p2
  lda f:st_fw+FW_DROP,x
  and #$FF
  clc
  adc f:st_fy
  sta f:st_fy
  phx
  lda [p2]
  and #$FF
  sta f:st_fn
  lda t5
  asl
  asl
  clc
  adc #FW_SLOT0
  sta f:st_fk
  lda #1
  sta f:st_fj
@pc: lda f:st_fn
  bne :+
  jmp @pd
: phy
  lda f:st_fj
  tay
  lda [p2],y                 ; dx | dy << 8
  ply
  sta f:st_fd
  lda f:st_fj
  clc
  adc #5
  sta f:st_fj
  lda f:st_fk                ; the slot's tile: (k >> 3) × 32 + (k & 7) × 2
  and #7
  asl
  sta t3
  lda f:st_fk
  and #$78
  asl
  asl
  ora t3
  sta f:st_ftl
  ; the 4: (x + dx, y + dy), mirrored left (x − dx − 15), up (y − dy − 15), both
  lda f:st_fd
  and #$FF
  clc
  adc f:st_fx
  sta f:st_fxr               ; x right
  lda f:st_fd
  and #$FF
  eor #$FFFF
  sec
  adc f:st_fx
  sec
  sbc #15
  sta f:st_fxl               ; x left
  lda f:st_fd
  xba
  and #$FF
  clc
  adc f:st_fy
  sta f:st_fyd               ; y down
  lda f:st_fd
  xba
  and #$FF
  eor #$FFFF
  sec
  adc f:st_fy
  sec
  sbc #15
  sta f:st_fyu               ; y up
  stz t4
  lda f:st_fyd
  sta t1
  jsr @one
  lda #$40
  sta t4
  lda f:st_fyd
  sta t1
  lda f:st_fxl
  jsr @two
  lda #$80
  sta t4
  lda f:st_fyu
  sta t1
  jsr @one
  lda #$C0
  sta t4
  lda f:st_fyu
  sta t1
  lda f:st_fxl
  jsr @two
  lda f:st_fk
  inc a
  sta f:st_fk
  lda f:st_fn
  dec a
  sta f:st_fn
  jmp @pc
@pd: plx
@nx: txa
  clc
  adc #16
  tax
  inc t5
  lda t5
  cmp #5
  beq :+
  jmp @b
: rts
@one: lda f:st_fxr
@two: pha
  lda f:st_ftl
  sta t3
  lda #2
  sta t0
  pla
  jmp StFwPut

; a sprite (DB $7E, Y OAM's byte, t2 the sprite): A = x, t1 = y, t3 = tile (9 bits), t4 = flips ($40 h, $80 v),
; t0 = 2 large / 0 small; the palette 3 + t5, priority 2. Off screen: none. Keeps t5.
StFwPut:
  .a16
  .i16
  cpy #512
  bcs @r
  sta t6
  clc
  adc #16
  cmp #272
  bcs @r
  lda t1
  clc
  adc #16
  cmp #240
  bcs @r
  A8
  lda t6
  sta oam,y
  lda t1
  sta oam+1,y
  lda t3
  sta oam+2,y
  lda t5
  clc
  adc #3
  asl
  ora t4
  ora #$20
  sta t4
  lda t3+1
  and #1
  ora t4
  sta oam+3,y
  A16
  lda t6
  xba
  and #1
  ora t0
  sta t0
  jsr StHib
  iny
  iny
  iny
  iny
  inc t2
@r: rts
; OAM's high bits: t0 (bit 0 x's ninth, bit 1 large) for sprite t2 (DB $7E)
StHib:
  .a16
  lda t2
  lsr
  lsr
  sta t1
  lda t2
  and #3
  beq @h0
  phx
  tax
  lda t0
: asl
  asl
  dex
  bne :-
  plx
  sta t0
@h0: phx
  ldx t1
  A8
  lda st_hib,x
  ora t0
  sta st_hib,x
  A16
  plx
  rts

; ---- StoryBeam (BeamBuild, st_on): the record's beam → b_p, lamp_sx / sy, b_fast, the levels → A ≠ 0 lit ----
StoryBeam:
  AI16
  phx
  phy
  lda f:st_shape
  cmp #$FFFF
  bne :+
  ply
  plx
  lda #0
  rtl
: sta t0
  asl
  adc t0
  tax
  lda f:st_sel               ; (the mode select's shapes: select.s)
  bne @sl
  lda f:ST_BEAM,x
  sta b_p
  lda f:ST_BEAM+1,x
  sta b_p+1
  bra @bp
@sl: lda f:SL_BEAM,x
  sta b_p
  lda f:SL_BEAM+1,x
  sta b_p+1
@bp:
  lda f:st_lx
  sta lamp_sx
  lda f:st_ly
  sta lamp_sy
  stz b_fast
  lda f:st_shape
  asl
  tax
  lda f:st_sel
  bne :+
  lda f:ST_BMX,x
  bra :++
: lda f:SL_BMX,x
: sta t0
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
@nf: lda f:st_m
  cmp f:st_lm
  beq @same
  sta f:st_lm
  ldx #0
  A8
@s: lda f:st_m
  sta WRMPYA
  txa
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
  ora #$60
  sta b_s60,x
  eor #$E0
  sta b_s80,x
  inx
  cpx #32
  bne @s
  A16
@same: ply
  plx
  lda #1
  rtl
