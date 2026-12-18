; GHOST TRAIN (SFC) — the debug mode (こあ 2026-12-17: SELECT + R on the title, 2026-12-17 moved off START: the player's own menu takes it; simple). A page on the menus'
; canvas (menu.s): the stage, the mode, the round, the lives to start with, no misses (ghosts and hazards do nothing and
; the cart jumps the gaps by itself), the music and the effects to hear; START GAME begins there.
; Up / down a row, left / right its value, B to do it, A back to the title.
; Code in bank $81 (CODE1). The state in bank $7F's spare block (after pause.s's PBK), kept until the power goes.

DBG = $7FDE00
dbg_go = DBG+0               ; 1 = GameStart takes the choices below (once)
dbg_st = DBG+2               ; the stage (0-16: 16 the bonus stage)
dbg_gm = DBG+4               ; the mode (mode.s GM_*)
dbg_rd = DBG+6               ; the round (1-9)
dbg_lv = DBG+8               ; the lives (1-9; 0: not set up yet)
dbg_inv = DBG+10             ; 1 = no misses (flow.s Die, the auto jump)
dbg_bgm = DBG+12
dbg_sfx = DBG+14
dbg_row = DBG+16
dbg_in = DBG+18              ; 1 = in the debug mode (DbgHook leaves it to the page itself)
DB_ROWS = 9
DB_Y0 = 44                   ; the first row's top, 16 apart
DB_XL = 40                   ; the labels' x, the values'
DB_XV = 152

.segment "CODE1"

; DbgHook (sys.s WaitFrame, every frame, A16 I16): SELECT + R anywhere → the debug mode (こあ 2026-12-18「デバッグ
; メニューへはいつでも行けるように」). The title keeps its own check (story.s StPlay: it puts the language back)
DbgHook:
  lda pad
  and #PAD_SELECT|PAD_R
  cmp #PAD_SELECT|PAD_R
  bne @r
  lda pad_new
  and #PAD_SELECT|PAD_R
  beq @r
  lda f:dbg_in
  bne @r
  lda f:st_on                ; (the title: its own)
  beq :+
  lda f:st_fl
  bit #SF_TITLE
  bne @r
: jml DebugAny
@r: rtl

; DebugAny: from wherever the frame was (the stack dropped): the sound and the screen off, the page; then the title
; (EXIT / A) or the game (START GAME)
DebugAny:
  AI16
  ldx #$1FFF
  txs
  jsl SndStop
  jsr DbOff
  lda #1
  sta f:dbg_in
  jsl DebugMenu
  pha
  lda #0
  sta f:dbg_in
  pla
  cmp #0
  beq :+
  jsr DbOff
  jml GameStart
: MUS MUS_TITLE
  lda #0
  sta f:mn_ph
  jml StoryAttract

; DbOff: as story.s StOff (the screen off, the video and HDMA set up anew, nothing queued)
DbOff:
  .a16
  .i16
  jsl ScreenOff
  lda #0
  sta f:st_on
  A8
  sta f:PS_ON
  A16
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

; DebugMenu (the title, SELECT + R) → A: 0 back to the title, 1 START GAME (dbg_go set)
DebugMenu:
  AI16
  lda f:dbg_lv
  bne :+
  lda #3
  sta f:dbg_lv
  lda #1
  sta f:dbg_rd
: lda #0
  sta f:dbg_row
  jsr MnLoad
  lda #48                    ; the head, gold, scale 2
  sta f:tx_x
  lda #12
  sta f:tx_y
  lda #2
  sta f:tx_s
  lda #MN_K_m
  sta f:tx_c
  lda #1
  sta f:tx_sh
  ldx #.loword(DS_HEAD)
  jsr DbTx
  lda #36                    ; the foot
  sta f:tx_x
  lda #196
  sta f:tx_y
  lda #1
  sta f:tx_s
  lda #MN_K_8
  sta f:tx_c
  ldx #.loword(DS_FOOT)
  jsr DbTx
  ldy #0
: phy
  tya
  jsr DbRow
  ply
  iny
  cpy #DB_ROWS
  bne :-
  jsr MnShow
@f: jsr MnFrame
@f2:
  AI16
  lda pad_new
  and #PAD_UP|PAD_DOWN
  beq @lr
  lda f:dbg_row
  pha
  ldx #1
  lda pad_new
  and #PAD_UP
  beq :+
  ldx #DB_ROWS-1
: txa
  clc
  adc f:dbg_row
  cmp #DB_ROWS
  bcc :+
  sbc #DB_ROWS
: sta f:dbg_row
  pla
  jsr DbRow
  lda f:dbg_row
  jsr DbRow
  SFX SFX_MOVE
  jmp @f
@lr: lda pad_new
  and #PAD_LEFT|PAD_RIGHT
  beq @ok
  ldx #1
  and #PAD_LEFT
  beq :+
  ldx #$FFFF
: stx t0
  jsr DbChange
  lda f:dbg_row
  jsr DbRow
  SFX SFX_MOVE
  jmp @f
@ok: lda pad_new
  and #PAD_B
  beq @bk
  lda f:dbg_row
  cmp #5
  bne :+
  lda f:dbg_bgm
  jsl SndPlay
  jmp @f
: cmp #6
  bne :+
  lda f:dbg_sfx
  jsl SndSfx
  jmp @f
: cmp #7
  bne :+
  lda #1
  sta f:dbg_go
  jsl SndStop
  SFX SFX_COIN
  lda #1
  rtl
: cmp #8
  beq :+
  jmp @f
: lda #0
  rtl
@bk: lda pad_new
  and #PAD_A
  bne :+
  jmp @f
: lda f:dbg_row
  cmp #5
  bne :+
  jsl SndStop
  jmp @f
: lda #0
  rtl

; DbChange: t0 = ±1 → the row's value stepped round its range
DbChange:
  .a16
  lda f:dbg_row
  asl
  tax
  lda f:DB_VAR,x
  beq @r                     ; (START GAME, EXIT)
  tax                        ; (the variable: an offset in DBG)
  lda f:DBG,x
  clc
  adc t0
  pha
  lda f:dbg_row
  asl
  tay
  pla
  phx
  tyx
  cmp f:DB_MIN,x
  bmi @lo
  cmp f:DB_MAX,x
  bcc @ok
  beq @ok
  lda f:DB_MIN,x             ; (past the top: the bottom)
  bra @ok
@lo: lda f:DB_MAX,x
@ok: plx
  sta f:DBG,x
@r: rts
DB_VAR: .word 2, 4, 6, 8, 10, 12, 14, 0, 0
DB_MIN: .word 0, 0, 1, 1, 0, 0, 0, 0, 0
DB_MAX: .word 16, 2, 9, 9, 1, MUS_ENTRY, SFX_TK11, 0, 0

; DbRow: A = the row → drawn again (cleared, its label, its value; gold when chosen)
DbRow:
  .a16
  pha
  asl
  asl
  asl
  asl
  clc
  adc #DB_Y0
  sta f:tx_y
  sec
  sbc #2
  sta f:rc_y
  lda #24
  sta f:rc_x
  lda #208
  sta f:rc_w
  lda #13
  sta f:rc_h
  lda #0
  sta f:rc_c
  jsr CvRect
  lda #1
  sta f:tx_s
  sta f:tx_sh
  lda #MN_K_7
  sta t2
  lda 1,s
  cmp f:dbg_row
  bne :+
  lda #MN_K_m
  sta t2
: lda t2
  sta f:tx_c
  lda #DB_XL
  sta f:tx_x
  lda 1,s
  asl
  tax
  lda f:DS_ROWS,x
  tax
  jsr DbTx
  ; the value
  lda #DB_XV
  sta f:tx_x
  lda 1,s
  asl
  tax
  jmp (.loword(DB_VAL),x)
DB_VAL: .word .loword(@st), .loword(@gm), .loword(@n), .loword(@n), .loword(@inv), .loword(@n), .loword(@n), .loword(@none), .loword(@none)
@none: pla
  rts
@st: pla
  lda f:dbg_st
  cmp #16
  bne :+
  ldx #.loword(DS_BONUS)
  jmp DbTx
: inc a
  jmp DbNum
@gm: pla
  lda f:dbg_gm
  asl
  tax
  lda f:DS_GM,x
  tax
  jmp DbTx
@inv: pla
  lda f:dbg_inv
  asl
  tax
  lda f:DS_OFFON,x
  tax
  jmp DbTx
@n: pla
  asl
  tax
  lda f:DB_VAR,x
  tax
  lda f:DBG,x
; DbNum: A (0-99) at tx_x, tx_y as two digits
DbNum:
  .a16
  ldx #0
: cmp #10
  bcc :+
  sbc #10
  inx
  bra :-
: clc
  adc #'0'
  xba
  pha
  txa
  clc
  adc #'0'
  ora 1,s
  sta f:mn_str
  pla
  lda #0
  sta f:mn_str+2
  lda #.loword(mn_str)
  sta f:tx_p
  lda #^mn_str
  sta f:tx_p+2
  jmp CvText
; DbTx: X = a string in this bank → drawn at tx_x, tx_y
DbTx:
  .a16
  txa
  sta f:tx_p
  lda #^DS_HEAD
  sta f:tx_p+2
  jmp CvText

DS_HEAD: .byte "DEBUG MODE", 0
DS_FOOT: .byte "B:OK  A:BACK  <>:CHANGE", 0
DS_ROWS: .word .loword(DS_R0), .loword(DS_R1), .loword(DS_R2), .loword(DS_R3), .loword(DS_R4), .loword(DS_R5), .loword(DS_R6), .loword(DS_R7), .loword(DS_R8)
DS_R0: .byte "STAGE", 0
DS_R1: .byte "MODE", 0
DS_R2: .byte "ROUND", 0
DS_R3: .byte "LIVES", 0
DS_R4: .byte "NO MISS", 0
DS_R5: .byte "MUSIC", 0
DS_R6: .byte "SOUND", 0
DS_R7: .byte "START GAME", 0
DS_R8: .byte "EXIT", 0
DS_BONUS: .byte "BONUS", 0
DS_GM: .word .loword(DS_NOR), .loword(DS_EZ), .loword(DS_ARC)
DS_NOR: .byte "NORMAL", 0
DS_EZ: .byte "EASY", 0
DS_ARC: .byte "ARCADE", 0
DS_OFFON: .word .loword(DS_OFF), .loword(DS_ON)
DS_OFF: .byte "OFF", 0
DS_ON: .byte "ON", 0

; DbJumpL (StepPlay, no misses on): the cart jumps 10 px before a broken rail's end, and holds it in the air
DbJumpL:
  AI16
  ldx c_rail
  cpx #$FFFF
  bne :+
  lda #PAD_JUMP
  tsb in_bits
  rtl
: lda rails+9,x
  and #$FF
  bne :+
  lda rails+2,x
  sec
  sbc c_x+1
  cmp #10
  bcs :+
  lda #PAD_JUMP
  tsb in_bits
  tsb in_new
: rtl
