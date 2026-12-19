; PETTANTAN! (Famicom) — the screens around the play: the title and its attract loop (cast, BEST 10), the mode
; select, the story (opening, the throne and its choice, the two endings), the stage intros, the name entry and
; THE END. Code in the SCREENS bank ($8000 = bank 2); pictures in pics.s.
IRQ_LEAD = 21

.segment "WRAM"
g_lang:    .res 1          ; 0 Japanese, 1 English
at_st:     .res 1          ; attract: 0 title, 1 cast, 2 scores
at_board:  .res 1          ; the table shown (0 EASY, 1 NORMAL, 2 ARCADE)
at_hl:     .res 1          ; the row just entered ($FF none)
sel:       .res 1
st_sc:     .res 1          ; story scene (SC_*)
st_ec:     .res 1          ; the throne's choice (0 serve, 1 tear)
st_shake:  .res 1
st_pic:    .res 1
en_name:   .res 3          ; name entry: letter indexes (0-29)
en_i:      .res 1
en_rank:   .res 1
fin_on:    .res 1
ck_l:      .res 2          ; the throne's clock: frames left of the 10 s
ck_sec:    .res 1          ; the seconds shown (ceil(ck_l / 60))
ck_sub:    .res 1          ; ck_l mod 60

SC_BITE   = 0
SC_KING   = 1
SC_DEAL   = 2
SC_SIGN   = 3
SC_THRONE = 4
SC_SERVE  = 5
SC_TEAR   = 6

.segment "SCREENS"
; ---------------- helpers ----------------
.macro TXT row, col, label, len
  lda #<label
  sta txt_p
  lda #>label
  sta txt_p+1
  ldx #len
  ldy #col
  lda #row
  jsr txt_at
.endmacro

; scr_off / scr_on: around a whole-screen change
scr_off:
  jsr ppu_off
  lda ppu_ctrl            ; (the story's shake may have left the nametable base at $2400)
  and #%11111110
  sta ppu_ctrl
  lda #0
  sta irq_on
  jsr oam_clear
  rts
scr_on:
  jmp ppu_on

; a screen of font text on black: R0-R2 blank, R3 the font; A = BG palette set (font_pals index)
font_screen:
  pha
  lda #$20
  sta PPUADDR
  lda #0
  sta PPUADDR
  ldx #4
  ldy #0
  lda #0
: sta PPUDATA
  iny
  bne :-
  dex
  bne :-
  pla
  asl
  asl
  asl
  asl
  tax
  ldy #0
: lda font_pals,x
  sta pal_buf,y
  lda spr_pal_scr,y
  sta pal_buf+16,y
  inx
  iny
  cpy #16
  bne :-
  lda pal_buf
  sta pal_buf+16
  lda #1
  sta pal_dirty
  lda #CHR_BLANK
  sta chr_bank+0
  sta chr_bank+1
  sta chr_bank+2
  lda #CHR_SCRFONT
  sta chr_bank+3
  lda #CHR_R6
  sta chr_bank+6
  lda #CHR_R7
  sta chr_bank+7
  lda #0
  sta scroll_x
  sta scroll_y
  rts
; the font screens' attributes: a shadow, set per block row, uploaded with rendering off
.segment "WRAM"
attr_sh:   .res 64
cd_gy:     .res 1          ; the stage card: the big letters' top row (OAM)
.segment "SCREENS"
attr_clear:
  lda #0
  ldx #63
: sta attr_sh,x
  dex
  bpl :-
  rts
attr_set:                  ; X = block row (0-14), A = palette: all 16 blocks of it
  and #3
  sta t0
  asl
  asl
  ora t0
  sta t1                  ; two blocks
  txa
  and #1
  beq :+
  lda t1
  asl
  asl
  asl
  asl
  sta t1
  lda #$0F
  bne :++
: lda #$F0
: sta t2                  ; the bits kept
  txa
  lsr
  asl
  asl
  asl
  tay
  ldx #8
: lda attr_sh,y
  and t2
  ora t1
  sta attr_sh,y
  iny
  dex
  bne :-
  rts
attr_upload:
  lda #$23
  sta PPUADDR
  lda #$C0
  sta PPUADDR
  ldx #0
: lda attr_sh,x
  sta PPUDATA
  inx
  cpx #64
  bne :-
  rts
; attributes: A = palette for the block row X (0-14), all 16 blocks (rendering off)
attr_row_now:
  sta t0
  asl
  asl
  ora t0
  sta t1
  asl
  asl
  asl
  asl
  ora t1                  ; the palette in all four quarters
  sta t1
  txa
  lsr
  asl
  asl
  asl                     ; (x / 2) * 8
  clc
  adc #$C0
  pha
  lda #$23
  sta PPUADDR
  pla
  sta PPUADDR
  ; a byte covers two block rows: keep it simple, the whole byte
  ldy #8
  lda t1
: sta PPUDATA
  dey
  bne :-
  rts
; palettes of the font screens: 0 title-like (yellow letters / white digits), and per-row colours
font_pals:
  ; 0: cast / scores / select / entry: P0 yellow, P1 grey, P2 cyan, P3 pink / red
  .byte $0F,$10,$30,$27, $0F,$10,$00,$10, $0F,$10,$30,$2A, $0F,$10,$30,$26
spr_pal_scr:
  .byte $0F,$0F,$30,$25, $0F,$0F,$30,$16, $0F,$0F,$12,$21, $0F,$0F,$17,$28

; numbers: sc_dig[0..5] at (A = row, Y = col), X = digits from the right (6 or 5 ...), leading zeros kept
num_at:
  stx t6
  sty t7
  jsr row_addr
  lda ptr
  clc
  adc t7
  sta ptr
  lda t6
  ldy #0
  jsr vb_open
  lda #6
  sec
  sbc t6
  tay
: lda sc_dig,y
  clc
  adc #TID_D0
  sta vbuf,x
  inx
  iny
  cpy #6
  bne :-
  rts

; far calls into the GAME bank
.macro GAMECALL r
  lda #<r
  sta far_ptr
  lda #>r
  sta far_ptr+1
  lda #0
  jsr far_call
.endmacro

; ---------------- the title and its attract loop ----------------
title_enter:
  lda #M_TITLE
  sta g_mode
  lda #0
  sta at_st
  lda #$FF
  sta at_hl
  jsr title_show
  ; the title tune keeps going round the attract loop (title → cast → BEST 10 → title) and back from the BEST 10
  ; after a name entry: start it only if it is not already the song playing (こあ2 2026-12-13「タイトルを放置して
  ; ると曲がループせずに途中で再生し直しになる」). snd_song is zeroed at power-on, so the first title still starts it.
  lda snd_song
  cmp #MUS_TITLE
  bne :+
  lda snd_rsong
  cmp #MUS_TITLE
  beq @keep
: lda #MUS_TITLE
  jmp mus_play
@keep:
  rts
title_show:
  jsr scr_off
  ldx #PIC_TITLE_JA
  lda g_lang
  beq :+
  ldx #PIC_TITLE_EN
: jsr pic_load
  ; the best scores line: NORMAL nnnnnn  ARCADE nnnnnn; the copyright
  jsr scr_on
  jsr title_hi
  lda #0
  sta g_t
  sta g_t+1
  rts
title_hi:
  TXT 24, 2, w_normal, 7
  lda #1
  jsr best_of
  lda #24
  ldy #9
  ldx #6
  jsr num_at
  TXT 24, 17, w_arcade, 7
  lda #2
  jsr best_of
  lda #24
  ldy #24
  ldx #6
  jsr num_at
  TXT 28, 8, w_copy, 15
  ; the language switch, named in the other language (the picture's lower half is the same in both: shared CHR)
  lda g_lang
  bne :+
  TXT 26, 8, w_sel_en, 16
  rts
: TXT 26, 7, w_sel_ja, 17
  rts
w_sel_en: TX "SELECT > ENGLISH"
w_sel_ja: TX "SELECT > JAPANESE"
w_normal: TX "NORMAL "
w_arcade: TX "ARCADE "
w_copy:   .byte TID_COPY, 0
          TX "2026 CALMDUST"
w_push:   TX "PUSH START"

title_step:
  inc g_t
  bne :+
  inc g_t+1
: lda at_st
  beq @title
  cmp #1
  bne :+
  jmp cast_step
: jmp scores_step
@title:
  jsr pic_tick
  ; PUSH START blinks (32 frames on, 32 off)
  lda g_t
  and #31
  bne @nb
  lda g_t
  and #32
  bne :+
  TXT 22, 11, w_push, 10
  jmp @nb
: lda #22
  jsr blank_row
@nb:
  ; SELECT: the language (saved)
  lda pad_new
  and #BTN_SEL
  beq :+
  lda g_lang
  eor #1
  sta g_lang
  jsr save_write
  lda #SFX_MOVE
  jsr sfx
  jmp title_show
: jsr start_pressed
  bcc :+
  rts
: ; 600 frames: the cast
  lda g_t+1
  cmp #>600
  bcc @r
  lda g_t
  cmp #<600
  bcc @r
  jmp cast_enter
@r:
  rts
; START (or A) on the attract screens: the mode select
start_pressed:
  lda pad_new
  and #BTN_ST|BTN_A
  beq @no
  lda #SFX_SELECT
  jsr sfx
  jsr select_enter
  sec
  rts
@no:
  clc
  rts

; ---- the cast ----
cast_enter:
  lda #1
  sta at_st
  jsr scr_off
  lda #0
  jsr font_screen
  TXT 2, 12, w_cast, 8
  jsr scr_on
  lda #0
  sta g_t
  sta g_t+1
  rts
w_cast: TX "- CAST -"
CAST_N = 6
cast_name_lo: .byte <c_py, <c_tg, <c_wi, <c_ta, <c_on, <c_da
cast_name_hi: .byte >c_py, >c_tg, >c_wi, >c_ta, >c_on, >c_da
cast_name_n:  .byte 7, 8, 7, 6, 5, 7
cast_desc_lo: .byte <d_py, <d_tg, <d_wi, <d_ta, <d_on, <d_da
cast_desc_hi: .byte >d_py, >d_tg, >d_wi, >d_ta, >d_on, >d_da
cast_desc_n:  .byte 15, 24, 22, 21, 21, 22
cast_pal:     .byte 2, 3, 2, 0, 2, 3      ; the name's colour: green, pink, green, gold, green, red
c_py: TX "TSUKIMI"
c_tg: TX "KUROBANE"
c_wi: TX "YURARIN"
c_ta: TX "PONTAN"
c_on: TX "AOBEE"
c_da: TX "KORORIN"
d_py: TX "THE MOON RABBIT"
d_tg: TX "THE MOCHI KING'S BAILIFF"
d_wi: TX "HITODAMA - FOLLOWS YOU"
d_ta: TX "TANUKI - ROLLS AT YOU"
d_on: TX "ONI - TOO BIG TO JUMP"
d_da: TX "DARUMA - JUMP OVER 100"
w_fan1: TX "GET THE FAN - B = GUST"
w_fan2: TX "200  400  800  1600  3200"
cast_step:
  ; a row every 30 frames from 20
  lda g_t+1
  bne @all
  lda g_t
  sec
  sbc #20
  bcs @far3300
  jmp @sp
@far3300:
  ldx #0
: cmp #30
  bcc :+
  sbc #30
  inx
  cpx #CAST_N
  bne :-
  beq @all
: cmp #0
  bne @sp
  ; row x appears now
  stx t9
  txa
  asl
  asl
  clc
  adc #4
  sta t8                  ; tile row of the name
  ldx t9
  lda cast_name_lo,x
  sta txt_p
  lda cast_name_hi,x
  sta txt_p+1
  lda cast_name_n,x
  tax
  ldy #7
  lda t8
  jsr txt_at
  ldx t9
  lda cast_desc_lo,x
  sta txt_p
  lda cast_desc_hi,x
  sta txt_p+1
  lda cast_desc_n,x
  tax
  ldy #7
  lda t8
  clc
  adc #1
  jsr txt_at
  jsr cast_attr
  jmp @sp
@all:
  lda g_t
  cmp #<221
  bne @sp
  lda g_t+1
  bne @sp
  TXT 27, 5, w_fan1, 22
  TXT 28, 4, w_fan2, 25
@sp:
  jsr cast_sprites
  jsr start_pressed
  bcc :+
  rts
: lda g_t+1
  cmp #>420
  bcc @r
  lda g_t
  cmp #<420
  bcc @r
  jmp scores_enter
@r:
  rts
; the name row's attribute bytes (via the queue): the actor's colour for its 32 px band
cast_attr:
  ldx t9
  lda cast_pal,x
  sta t0
  asl
  asl
  ora t0
  sta t1
  asl
  asl
  asl
  asl
  ora t1
  sta t1
  ; attribute row: (tile row / 4) → $23C0 + (t8 / 4) * 8
  lda t8
  lsr
  lsr
  asl
  asl
  asl
  clc
  adc #$C0
  sta ptr
  lda #$23
  sta ptr+1
  lda #8
  ldy #0
  jsr vb_open
  lda t1
  ldy #8
: sta vbuf,x
  inx
  dey
  bne :-
  rts
cast_sprites:
  lda #0
  sta oam_i
  lda #0
  sta ms_flip
  lda #$FF
  sta ms_pal
  lda #0
  sta ms_pri
  ldx #0
@a:
  stx t9
  ; shown once its row is out: t >= 20 + 30 i
  lda g_t+1
  bne :+
  lda cast_t,x
  cmp g_t
  bcs @n
: lda cast_ms_lo,x
  sta ptr
  lda cast_ms_hi,x
  sta ptr+1
  lda cast_sx,x
  sta ms_x
  txa
  asl
  asl
  asl
  asl
  asl                     ; 32 per row
  clc
  adc #28
  clc
  adc cast_dy,x
  sta ms_y
  lda #0
  sta ms_y+1
  lda #CHR_PY
  sta chr_bank+4
  lda #CHR_R5
  sta chr_bank+5
  lda #<draw_meta
  sta far_ptr
  lda #>draw_meta
  sta far_ptr+1
  lda #0
  jsr far_call
@n:
  ldx t9
  inx
  cpx #CAST_N
  bne @a
  jmp oam_clear_rest
cast_t:  .byte 20, 50, 80, 110, 140, 170
cast_sx: .byte 28, 20, 28, 28, 16, 28
cast_dy: .byte 0, $F0, 0, 0, $F8, 0   ; the tengu's picture sits 8 px down in its 32 (spritegfx)
cast_ms_lo: .byte <ms_py_stand, <ms_tg_idle0, <ms_wisp0, <ms_tanuki0, <ms_oni0, <ms_daruma0
cast_ms_hi: .byte >ms_py_stand, >ms_tg_idle0, >ms_wisp0, >ms_tanuki0, >ms_oni0, >ms_daruma0

; ---- BEST 10 ----
scores_enter:
  lda #2
  sta at_st
  inc at_board
  lda at_board
  cmp #3
  bcc :+
  lda #0
  sta at_board
: lda #$FF
  sta at_hl
scores_show:              ; the table at_board, row at_hl blinking
  jsr scr_off
  lda #0
  jsr font_screen
  ; row colours: BEST 10 yellow, the mode's name in its colour, 1st yellow, 2nd grey, 3rd pink, the rest cyan
  jsr attr_clear
  ldx #0
: stx t9
  lda sc_rowpal,x
  jsr attr_set
  ldx t9
  inx
  cpx #15
  bne :-
  ldx at_board
  lda board_pal,x
  ldx #2
  jsr attr_set
  jsr attr_upload
  lda #0
  sta g_t
  sta g_t+1
  TXT 2, 12, w_best, 7
  ldx at_board
  lda mode_w_lo,x
  sta txt_p
  lda mode_w_hi,x
  sta txt_p+1
  lda mode_w_n,x
  tax
  lda #13
  sec
  sbc #0
  ldy #13
  lda #4
  jsr txt_at
  lda #0
  sta t9
@row:
  jsr scores_row
  inc t9
  lda t9
  cmp #10
  bne @row
  jmp scr_on
sc_rowpal: .byte 0, 0, 0, 0, 1, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2   ; block rows: rank 1 in row 7 = block 3
board_pal: .byte 0, 2, 3      ; EASY gold, NORMAL green, ARCADE pink
w_best: TX "BEST 10"
mode_w_lo: .byte <w_easy, <w_normal, <w_arcade, <w_tut
mode_w_hi: .byte >w_easy, >w_normal, >w_arcade, >w_tut
mode_w_n:  .byte 4, 6, 6, 8
w_easy: TX "EASY"
w_tut: TX "TUTORIAL"
; scores_row: row t9 of the table at_board: " 1. NAM  0030000"
scores_row:
  lda t9
  asl
  clc
  adc #7
  sta t8
  jsr row_addr
  lda ptr
  clc
  adc #8
  sta ptr
  lda #16
  ldy #0
  jsr vb_open
  ; rank
  lda t9
  cmp #9
  bne :+
  lda #TID_D1
  sta vbuf,x
  lda #TID_D0
  bne :++
: lda #0
  sta vbuf,x
  lda t9
  clc
  adc #TID_D1
: sta vbuf+1,x
  lda #TID_DOT
  sta vbuf+2,x
  lda #0
  sta vbuf+3,x
  ; the entry
  stx t7
  lda at_board
  ldx t9
  jsr sv_entry            ; ptr2 = entry (3 name + 6 digits)
  ldx t7
  ldy #0
: lda (ptr2),y
  sta vbuf+4,x
  inx
  iny
  cpy #3
  bne :-
  ldx t7
  lda #0
  sta vbuf+7,x
  sta vbuf+8,x
  sta vbuf+9,x
  ldy #3
: lda (ptr2),y
  clc
  adc #TID_D0
  sta vbuf+10,x
  inx
  iny
  cpy #9
  bne :-
  rts
scores_step:
  ; the new entry blinks
  lda at_hl
  bmi @nb
  lda g_t
  and #7
  bne @nb
  sta t9
  lda at_hl
  sta t9
  lda g_t
  and #8
  beq :+
  lda t9
  asl
  clc
  adc #7
  jsr blank_row
  jmp @nb
: jsr scores_row
@nb:
  ; just after a game (the name entry's row blinks): START / A goes back to the title, not on to the mode select
  ; (こあ 2026-12-12「ゲームオーバーで…スタートを押すと…タイトル画面に戻るようにしてほしい」)
  lda at_hl
  bmi @att
  lda pad_new
  and #BTN_ST|BTN_A
  beq :+
  lda #SFX_SELECT
  jsr sfx
  jmp title_enter
@att:
  jsr start_pressed
  bcc :+
  rts
: lda g_t+1
  cmp #>420
  bcc @r
  lda g_t
  cmp #<420
  bcc @r
  jmp title_enter
@r:
  rts

; ---------------- the mode select: select.s ----------------

; ---------------- the story ----------------
; (+3: round 2, the throne's and the tear's own words over the same scenes: THRONE2 at 7, TEAR2 at 9; +6: round 3 on,
;  THRONE3 at 10, TEAR3 at 12; 8 and 11 unused)
st_pic_ja: .byte PIC_ST_BITE_JA, PIC_ST_KING_JA, PIC_ST_DEAL_JA, PIC_ST_SIGN_JA, PIC_ST_THRONE_JA, PIC_ST_SERVE_JA, PIC_ST_TEAR_JA, PIC_ST_THRONE2_JA, PIC_ST_SERVE_JA, PIC_ST_TEAR2_JA, PIC_ST_THRONE3_JA, PIC_ST_SERVE_JA, PIC_ST_TEAR3_JA
st_pic_en: .byte PIC_ST_BITE_EN, PIC_ST_KING_EN, PIC_ST_DEAL_EN, PIC_ST_SIGN_EN, PIC_ST_THRONE_EN, PIC_ST_SERVE_EN, PIC_ST_TEAR_EN, PIC_ST_THRONE2_EN, PIC_ST_SERVE_EN, PIC_ST_TEAR2_EN, PIC_ST_THRONE3_EN, PIC_ST_SERVE_EN, PIC_ST_TEAR3_EN
opening_enter:
  lda #MUS_OP1             ; the opening's first phrase (the panels start the rest)
  jsr mus_play
  lda #SC_BITE
story_enter:               ; A = scene
  sta st_sc
  lda #M_STORY
  sta g_mode
  jsr scr_off
  ldx st_sc
  lda g_round             ; round 2 on: the throne and the tear say their own (game.js ENDING2 / TEAR2)
  cmp #2
  bcc @r1
  cpx #SC_THRONE
  beq @r2
  cpx #SC_TEAR
  bne @r1
@r2:
  inx
  inx
  inx
  lda g_round             ; round 3 on: his bluster gone (game.js ENDING3 / TEAR3)
  cmp #3
  bcc @r1
  inx
  inx
  inx
@r1:
  lda st_pic_ja,x
  ldy g_lang
  beq :+
  lda st_pic_en,x
: tax
  jsr pic_load
  ; the shake (scroll x -2 / +2) shows 2 dots of the other nametable at an edge: its first and last columns blank
  lda ppu_ctrl
  ora #%00000100          ; down a column
  sta PPUCTRL
  ldy #0
@nt1:
  lda #$24
  sta PPUADDR
  sty PPUADDR
  lda #0
  ldx #30
: sta PPUDATA
  dex
  bne :-
  tya
  eor #31
  tay
  bne @nt1
  lda ppu_ctrl
  sta PPUCTRL
  jsr scr_on
  lda #0
  sta st_shake
  sta g_t
  sta g_t+1
  lda st_sc
  cmp #SC_THRONE
  bne :+
  lda #1
  sta st_ec
  jmp ec_init
: rts
story_step:
  inc g_t
  bne :+
  inc g_t+1
: jsr pic_tick
  ; shake (the paw stamp, the tear)
  lda #0
  sta scroll_x
  lda st_shake
  beq :+
  dec st_shake
  lda g_frame
  and #2
  asl
  sec
  sbc #2
  sta scroll_x
  ; -2: the base at $2400, so the line starts in its last column and goes on into the picture (from $2000, x 254
  ; was followed by all of $2400: the screen showed the other nametable); +2: $2400's first column at the right edge
: lda ppu_ctrl
  and #%11111110
  ldx scroll_x
  bpl :+
  ora #1
: sta ppu_ctrl
  inc g_frame
  lda st_sc
  cmp #SC_THRONE
  bcc @opening
  beq @throne
  jmp @end
@opening:
  ; START: straight to the first stage
  lda pad_new
  and #BTN_ST
  beq :+
  lda g_t
  cmp #11
  bcc :+
  jmp to_first_stage
: lda st_sc
  cmp #SC_SIGN
  bne :+
  lda g_t+1
  bne :+
  lda g_t
  cmp #120
  bne :+
  lda #SFX_STAMP
  jsr sfx
  lda #8
  sta st_shake
: jsr story_typing        ; C = typed out
  bcc @r
  ; A after it's typed out, or as its phrase of the opening's song ends (each panel plays its own 4 bars, MUS_OP1 +
  ; panel: the song closes with the last panel, game.js OP_T): the next panel, and its phrase
  lda pad_new
  and #BTN_A
  bne @next
  lda snd_mon
  bne @r
@next:
  ldx st_sc
  inx
  cpx #SC_THRONE
  bne @far9460
  jmp to_first_stage
@far9460:
  txa
  clc
  adc #MUS_OP1
  jsr mus_play
  cpx #SC_SIGN
  bne :+
  lda #SFX_DOOR
  jsr sfx
  ldx #SC_SIGN
: txa
  jmp story_enter
@r:
  rts
@throne:
  jsr story_typing
  bcc @r
  ; the choice: the chosen word white with a blinking >, the other red
  lda pad_new
  and #BTN_L|BTN_R|BTN_U|BTN_D
  beq :+
  lda st_ec
  eor #1
  sta st_ec
  lda #SFX_MOVE
  jsr sfx
: jsr throne_choice
  jsr ec_clock            ; C: the 10 s are up, the one the cursor is on is taken
  bcs :+
  lda pad_new
  and #BTN_A|BTN_ST
  beq @r
: jsr mus_stop
  lda st_ec
  bne :+
  lda #MUS_OVER
  jsr mus_play
  lda #SC_SERVE
  jmp story_enter
: lda #SFX_BONK
  jsr sfx
  lda #SFX_KICK
  jsr sfx
  lda #SC_TEAR
  jsr story_enter
  lda #20
  sta st_shake
  rts
@end:
  jsr story_typing
  bcc @r2
  lda pad_new
  and #BTN_A
  beq :+
  jsr past_full_30
  bcs @go
: jsr past_full_260
  bcc @r2
@go:
  lda st_sc
  cmp #SC_SERVE
  bne :+
  jmp after_game          ; BAD END: the game is over
: jmp tear_next           ; torn: pay it all again (the bonus stage, then the next round)
@r2:
  rts
; story_typing: A presses while typing jump to the end; C = typed out (t > full)
story_typing:
  lda g_t+1
  cmp pic_full+1
  bcc @typing
  bne @done
  lda g_t
  cmp pic_full
  bcc @typing
  beq @typing
@done:
  sec
  rts
@typing:
  lda pad_new
  and #BTN_A
  beq :+
  jsr pic_to_full
  lda pic_full
  sta g_t
  lda pic_full+1
  sta g_t+1
: clc
  rts
; carry set when g_t > full + n
past_full_30:
  lda #30
  bne past_full
past_full_260:
  lda #<260
  sta t0
  lda #>260
  bne past_full2
past_full:
  sta t0
  lda #0
past_full2:
  sta t1
  lda pic_full
  clc
  adc t0
  sta t0
  lda pic_full+1
  adc t1
  sta t1
  lda g_t
  cmp t0
  lda g_t+1
  sbc t1
  rts                     ; C set when t >= full + n
throne_choice:
  lda st_ec
  ldx #0
  jsr pic_alt_put         ; the chosen: white, with its >
  lda st_ec
  eor #1
  ldx #1
  jsr pic_alt_put         ; the other: red
  lda g_t
  and #8
  bne :+
  rts
: ; the > off: its cell on both rows
  lda g_lang
  asl
  ora st_ec
  tax
  lda cur_cell,x
  sta t7
  lda #26
  jsr row_addr
  lda ptr
  clc
  adc t7
  sta ptr
  lda #2
  ldy #$80
  jsr vb_open
  lda #0
  sta vbuf,x
  sta vbuf+1,x
  rts
cur_cell: .byte 2, 16, 3, 15     ; the > of SERVE / TEAR (Japanese, English)

; ---- the throne's 10 s (こあ 2026-12-16「10秒の時限制に」; game.js EC_LIM on js/modesel.js limTick / limClock) ----
; The arcade's clock in the top right: a box with TIME, the seconds at 2x and a bar running down, red over the last
; 5 s with the digits shaking, ticking each of those seconds; at 0 the one the cursor is on is taken (TEAR IT UP unless
; moved). Sprites from CHR_CLOCK (tools/clock.py) at R4 (the throne's picture has none of its own), slots 0-15; the
; box's black is the blank tile, written under it on the first frame.
CK_X = 216
CK_Y = 12
ec_init:                  ; (story_enter, the throne)
  lda #<600
  sta ck_l
  lda #>600
  sta ck_l+1
  lda #10
  sta ck_sec
  lda #0
  sta ck_sub
  lda #CHR_CLOCK
  sta chr_bank+4
  ldx #15                 ; the sprite palettes
: lda ck_pal,x
  sta pal_buf+16,x
  dex
  bne :-
  lda #1
  sta pal_dirty
  rts
; 0: the light edge, TIME, the digits; 1: the same over the last 5 s (red); 2 / 3: the bar, orange / red
ck_pal: .byte $0F, $01, $32, $38,  $0F, $01, $26, $26,  $0F, $27, $27, $27,  $0F, $16, $16, $16
; ec_clock: a frame of the choice (after the lines are typed out); C set when the time is up
ec_clock:
  lda ck_l
  ora ck_l+1
  bne :+
  sec                     ; (already 0)
  rts
: lda ck_l                ; the first frame: the cells under the box to the blank tile (columns 27-31, rows 1-5)
  cmp #<600
  bne @run
  lda ck_l+1
  cmp #>600
  bne @run
  lda #27
  sta t2
@blk:
  lda #1
  jsr row_addr
  lda ptr
  clc
  adc t2
  sta ptr
  lda #5
  ldy #$80
  jsr vb_open
  lda #0
  sta vbuf,x
  sta vbuf+1,x
  sta vbuf+2,x
  sta vbuf+3,x
  sta vbuf+4,x
  inc t2
  lda t2
  cmp #32
  bne @blk
@run:
  ; a frame less: ck_l, its seconds (rounded up) and the frames into the second
  lda ck_l
  bne :+
  dec ck_l+1
: dec ck_l
  lda ck_sub
  bne :+
  lda #59                 ; 60k -> 60k - 1: the same second
  sta ck_sub
  bne @counted
: dec ck_sub
  bne @counted
  dec ck_sec              ; 60k + 1 -> 60k: a second gone
  lda ck_sec
  beq @counted
  cmp #6
  bcs @counted
  lda #SFX_TICK           ; each of the last 5
  jsr sfx
@counted:
  ; the palette: 0, or 1 over the last 5 s (the bar's: 2 / 3)
  ldy #0
  lda ck_sec
  cmp #6
  bcs :+
  iny
: sty t3
  ; the shake: the digits 1 dot right over the last 5 s while ck_sub > 50 (and frames are left)
  lda #0
  sta t4
  cpy #0
  beq :+
  lda ck_l
  ora ck_l+1
  beq :+
  lda ck_sub
  cmp #51
  bcc :+
  inc t4
: ldx #0
  ; the top: 5 sprites from y - 5
  ldy #0
@top:
  lda #CK_Y - 5 - 1
  sta oam,x
  tya
  asl
  ora #1
  sta oam+1,x
  lda t3
  sta oam+2,x
  tya
  asl
  asl
  asl
  adc #CK_X
  sta oam+3,x
  inx
  inx
  inx
  inx
  iny
  cpy #5
  bne @top
  ; the left edge below it, twice (y + 11, y + 14: to the box's last line)
  lda #CK_Y + 11 - 1
  sta oam,x
  lda #CK_Y + 14 - 1
  sta oam+4,x
  lda #5 * 2 + 1
  sta oam+1,x
  sta oam+5,x
  lda t3
  sta oam+2,x
  sta oam+6,x
  lda #CK_X
  sta oam+3,x
  sta oam+7,x
  txa
  clc
  adc #8
  tax
  ; the digits: the tens (0 or 1) at x + 4, the ones at x + 20
  lda ck_sec
  ldy #0
  cmp #10
  bcc :+
  sbc #10
  iny
: sta t5
  lda #CK_X + 4
  sta t8
  tya
  jsr @dig
  lda #CK_X + 20
  sta t8
  lda t5
  jsr @dig
  ; the bar: fw = round(31 * ck_l / 600) = (31 * ck_l + 300) / 600
  lda #<300
  sta t6
  lda #>300
  sta t7
  ldy #31
: lda t6
  clc
  adc ck_l
  sta t6
  lda t7
  adc ck_l+1
  sta t7
  dey
  bne :-
: lda t6                  ; / 600
  sec
  sbc #<600
  sta t0
  lda t7
  sbc #>600
  bcc :+
  sta t7
  lda t0
  sta t6
  iny
  bne :-
: sty t6                  ; fw
  lda #CK_X + 3
  sta t7                  ; where the next piece goes
  cpy #8
  bcc @short
@full:                    ; 8-dot pieces, the last one moved back to end at x + 3 + fw
  lda t6
  cmp #8
  bcc @fend
  lda t7
  jsr @bar8
  lda t7
  clc
  adc #8
  sta t7
  lda t6
  sec
  sbc #8
  sta t6
  jmp @full
@fend:
  lda t6
  beq @hide
  clc
  adc t7
  sec
  sbc #8
  jsr @bar8
  jmp @hide
@short:
  cpy #4
  bcc @dots
  lda #CK_X + 3           ; 4-7: two 4-dot pieces
  ldy #7 * 2 + 1
  jsr @bar
  lda t6
  clc
  adc #CK_X + 3 - 4
  ldy #7 * 2 + 1
  jsr @bar
  jmp @hide
@dots:                    ; 1-3: single dots
  lda t6
  beq @hide
  dec t6
  lda t7
  inc t7
  ldy #8 * 2 + 1
  jsr @bar
  jmp @dots
@hide:
  lda #$FF                ; the rest of the clock's 16 sprites
: cpx #16 * 4
  bcs :+
  sta oam,x
  inx
  inx
  inx
  inx
  bne :-
: lda ck_l                ; C: the last frame of the 10 s
  ora ck_l+1
  beq :+
  clc
  rts
: sec
  rts
@bar8:
  ldy #6 * 2 + 1
@bar:                     ; A = x, Y = tile
  sta oam+3,x
  tya
  sta oam+1,x
  lda #CK_Y + 27 - 1
  sta oam,x
  lda t3
  ora #2
  sta oam+2,x
  inx
  inx
  inx
  inx
  rts
@dig:                     ; A = digit: its two halves (pairs 9 + 2d, 10 + 2d) at t8 (+ the shake)
  asl
  asl
  clc
  adc #9 * 2 + 1
  sta oam+1,x
  adc #2
  sta oam+5,x
  lda #CK_Y + 12 - 1
  sta oam,x
  sta oam+4,x
  lda t3
  sta oam+2,x
  sta oam+6,x
  lda t8
  clc
  adc t4
  sta oam+3,x
  adc #8
  sta oam+7,x
  txa
  clc
  adc #8
  tax
  rts
to_first_stage:
  jsr mus_stop
  lda #MUS_START
  jsr mus_play
  jmp intro_enter

; ---------------- the stage intro ----------------
intro_ja: .byte PIC_INTRO0_JA, PIC_INTRO1_JA, PIC_INTRO2_JA, PIC_INTRO3_JA, PIC_INTRO4_JA
intro_en: .byte PIC_INTRO0_EN, PIC_INTRO1_EN, PIC_INTRO2_EN, PIC_INTRO3_EN, PIC_INTRO4_EN
intro_enter:
  lda #M_INTRO
  sta g_mode
  jsr scr_off
  ; stage 1 of rounds 2+: the interest
  ldx g_stage
  lda intro_ja,x
  ldy g_lang
  beq :+
  lda intro_en,x
: cpx #0
  bne :+
  ldy g_round
  cpy #2
  bcc :+
  lda #PIC_INTROR_JA
  cpy #3                  ; round 3 on: his bluster peels away (game.js ROUND_Q)
  bcc @rj
  lda #PIC_INTROR3_JA
@rj:
  ldy g_lang
  beq :+
  lda #PIC_INTROR_EN
  ldy g_round
  cpy #3
  bcc :+
  lda #PIC_INTROR3_EN
: tax
  jsr pic_load
  lda #0
  sta g_t
  sta g_t+1
  ; the card's sprites: the rollers, the letters dropping in (tools/card.py)
  lda #CHR_CARD0
  sta chr_bank+4
  lda #CHR_CARD1
  sta chr_bank+5
  lda #CARD_GY
  jsr card_round2
  bcc :+
  lda #CARD_GY + 16
: sta cd_gy
  jsr card_sprites
  jmp scr_on
card_round2:              ; C = stage 1 of a round 2+ (keeps A)
  ldx g_stage
  bne :+
  ldx g_round
  cpx #2
  rts
: clc
  rts
round_digits:             ; A (1-99) → sc_dig[4..5], [0..3] = 0
  ldx #0
: cmp #10
  bcc :+
  sbc #10
  inx
  bne :-
: sta sc_dig+5
  stx sc_dig+4
  rts
intro_step:
  inc g_t
  bne :+
  inc g_t+1
: jsr pic_tick
  ; rounds 2+: the number in ROUND n once the paper is open, and in his word when the typing gets there
  jsr card_round2
  bcc @nd
  lda g_t
  cmp #24
  bne :+
  jsr card_hdr
: ldx g_lang
  lda g_t
  cmp card_digt,x
  bne @nd
  jsr card_qnum
@nd:
  jsr card_sprites
  ; the sounds (as the arcade's introSfx): the paper unrolling, rolling up (the King's seal at 47 lands silently: the stamp
  ; sound is the PAID seal's alone, こあ2 2026-12-15)
  lda g_t+1
  bne @ns
  lda g_t
  ldx #SFX_SCROLL
  cmp #2
  beq @s
  cmp #132
  bne @ns
@s:
  txa
  jsr sfx
@ns:
  lda g_t
  cmp #CARD_T_END
  bcc @r
  ; to the stage (the GAME bank)
  GAMECALL stage_enter
@r:
  rts

; ---- the card's sprites: the rollers at the paper's edges, the big letters while they drop and bounce
card_sprites:
  ldx #0
  ldy g_t
  lda card_hw,y
  cmp #2
  bcc @letters
  sta t0
  lda #124
  sec
  sbc t0
  sta t1                  ; left roller
  lda #124
  clc
  adc t0
  sta t2                  ; right roller
  lda #CARD_Y0 - 1
  sta t3
  ldy #0
@roll:
  lda #CARD_ROLL_BODY
  sta t4
  lda #0
  sta t5
  cpy #0
  bne :+
  lda #CARD_ROLL_TOP
  sta t4
: cpy #9
  bne :+
  lda #CARD_ROLL_TOP
  sta t4
  lda #$80                ; the bottom: the top flipped
  sta t5
: lda t3
  sta oam,x
  sta oam+4,x
  lda t4
  sta oam+1,x
  sta oam+5,x
  lda t5
  sta oam+2,x
  sta oam+6,x
  lda t1
  sta oam+3,x
  lda t2
  sta oam+7,x
  txa
  clc
  adc #8
  tax
  lda t3
  clc
  adc #16
  sta t3
  iny
  cpy #10
  bne @roll
@letters:
  ldy #0
@l:
  sty t6
  lda g_t
  sec
  sbc card_ls,y
  bcc @ln
  beq @ln
  cmp #CARD_DROP
  bcs @ln
  tay
  lda cd_gy
  clc
  adc card_dy-1,y
  sec
  sbc #1
  sta t3                  ; the top row's OAM y
  ldy t6
  lda card_lx,y
  sta t1
  ; its six tiles: card_lt + 6 i (the digit: card_ld + 6 stage)
  cpy #5
  bcc :+
  lda g_stage
  clc
  adc #5
  tay
: tya
  asl
  sta t7
  asl
  adc t7
  sta t7
  ldy #0
@c:
  lda t3
  sta oam,x
  tya
  and #1
  beq :+
  lda t3
  clc
  adc #16
  sta oam,x
: sty t8
  tya
  clc
  adc t7
  tay
  lda card_lt,y
  sta oam+1,x
  lda #1
  sta oam+2,x
  ldy t8
  tya
  lsr
  asl
  asl
  asl                     ; column * 8
  clc
  adc t1
  sta oam+3,x
  inx
  inx
  inx
  inx
  iny
  cpy #6
  bne @c
@ln:
  ldy t6
  iny
  cpy #6
  bne @l
  stx oam_i
  jmp oam_clear_rest

; ---- the round number (rounds 2+): in the card's own digit tiles
card_put:                 ; A = tile at ptr
  pha
  lda #1
  ldy #0
  jsr vb_open
  pla
  sta vbuf,x
  rts
card_hdr:                 ; ROUND n: tens first
  lda g_round
  jsr round_digits
  lda #<CARD_HDIG
  sta ptr
  lda #>CARD_HDIG
  sta ptr+1
  ldx g_lang
  lda card_l10,x
  sta t8
  lda sc_dig+4
  beq :+
  clc
  adc t8
  tax
  lda card_dh,x
  jsr card_put
  inc ptr
: lda sc_dig+5
  clc
  adc t8
  tax
  lda card_dh,x
  jmp card_put
card_qnum:                ; his word: the units in the # cell, the tens to its left (Japanese: full-width 2 x 2)
  lda g_round
  jsr round_digits
  ldx g_lang
  lda card_qlo,x
  sta ptr
  lda card_qhi,x
  sta ptr+1
  lda sc_dig+5
  jsr @dig
  lda sc_dig+4
  beq @r
  ldx g_lang
  bne :+
  dec ptr                 ; (Japanese: two cells)
: dec ptr
@dig:                     ; A = the digit at ptr
  ldx g_lang
  bne @en
  asl
  asl
  sta t9
  jsr @col                ; the left column, then the right
  inc ptr
  inc t9
  jsr @col
  dec ptr
  rts
@col:
  lda #2
  ldy #$80
  jsr vb_open
  ldy t9
  lda card_dg,y
  sta vbuf,x
  lda card_dg+2,y
  sta vbuf+1,x
  rts
@en:
  tay
  lda card_dq,y
  jmp card_put
@r:
  rts
card_l10: .byte 0, 10
.include "gen/card.inc"
.segment "SCREENS"

; ---------------- after a game: the name entry if it made the table ----------------
after_game:
  ; the mode's table: find the rank (first entry the score beats)
  lda g_gm
  sta at_board
  ldx #0
@f:
  stx en_rank
  lda at_board
  jsr sv_entry
  ldy #3
@c:
  lda (ptr2),y
  sta t0
  tya
  tax
  lda score_d-3,x
  cmp t0
  bcc @lower
  bne @higher
  iny
  cpy #9
  bne @c
@lower:
  ldx en_rank
  inx
  cpx #10
  bne @f
  ; not in the table: the title
  jmp title_enter
@higher:
  ; the name entry
  lda #M_ENTRY
  sta g_mode
  jsr scr_off
  lda #0
  jsr font_screen
  ldx #2
: lda sv_name,x
  sta en_name,x
  dex
  bpl :-
  lda #0
  sta en_i
  sta g_t
  sta g_t+1
  lda #MUS_ENTRY
  jsr mus_play
  TXT 3, 8, w_congrats, 16
  TXT 7, 8, w_enter, 15
  TXT 9, 9, w_score, 6
  ldx #5
: lda score_d,x
  sta sc_dig,x
  dex
  bpl :-
  lda #9
  ldy #15
  ldx #6
  jsr num_at
  TXT 15, 14, w_lines, 5
  TXT 20, 2, w_help1, 27
  TXT 22, 10, w_help2, 12
  jmp scr_on
w_lines: TX "- - -"
w_congrats: TX "CONGRATULATIONS!"
w_enter: TX "ENTER YOUR NAME"
w_score: TX "SCORE "
w_help1: .byte TID_UP, TID_DOWN
         TX " SELECT   A NEXT   B BACK"
w_help2: TX "START = DONE"
NAME_AL = 30
name_tid: ; ABCDEFGHIJKLMNOPQRSTUVWXYZ.-♥★
  .repeat 26, I
    .byte TID_A + I
  .endrepeat
  .byte TID_DOT, TID_DASH, TID_HEART, TID_STAR
entry_step:
  inc g_t
  bne :+
  inc g_t+1
: ldx en_i
  lda pad_new
  and #BTN_U|BTN_R
  beq :+
  inc en_name,x
  lda en_name,x
  cmp #NAME_AL
  bcc @mv
  lda #0
  sta en_name,x
  beq @mv
: lda pad_new
  and #BTN_D|BTN_L
  beq @nm
  dec en_name,x
  bpl @mv
  lda #NAME_AL - 1
  sta en_name,x
@mv:
  lda #SFX_MOVE
  jsr sfx
@nm:
  lda pad_new
  and #BTN_ST
  bne @commit
  lda pad_new
  and #BTN_A
  beq :+
  lda #SFX_SELECT
  jsr sfx
  inc en_i
  lda en_i
  cmp #3
  bcs @commit
: lda pad_new
  and #BTN_B
  beq :+
  lda en_i
  beq :+
  dec en_i
  lda #SFX_MOVE
  jsr sfx
: ; a minute: done
  lda g_t+1
  cmp #>3600
  bcc @draw
  lda g_t
  cmp #<3600
  bcc @draw
@commit:
  lda #SFX_SELECT
  jsr sfx
  jmp entry_commit
@draw:
  ; the three letters at row 14, cols 14 16 18, the current one blinking
  lda #14
  jsr row_addr
  lda ptr
  clc
  adc #13
  sta ptr
  lda #6
  ldy #0
  jsr vb_open
  stx t2
  ldy #0
@l:
  ldx en_name,y
  lda name_tid,x
  cpy en_i
  bne @s
  ldx g_t
  cpx #0
  pha
  txa
  and #8
  tax
  pla
  cpx #0
  beq @s
  lda #0
@s:
  ldx t2
  sta vbuf+1,x
  lda #0
  sta vbuf,x
  inx
  inx
  stx t2
  iny
  cpy #3
  bne @l
  ; Pyon cheering
  lda #0
  sta oam_i
  sta ms_flip
  sta ms_pri
  lda #$FF
  sta ms_pal
  lda #120
  sta ms_x
  lda #196
  sta ms_y
  lda #0
  sta ms_y+1
  lda #<ms_py_cheer
  sta ptr
  lda #>ms_py_cheer
  sta ptr+1
  lda #CHR_PY + PYF_CHEER
  sta chr_bank+4
  lda #<draw_meta
  sta far_ptr
  lda #>draw_meta
  sta far_ptr+1
  lda #0
  jsr far_call
  jmp oam_clear_rest

entry_commit:
  ; move the entries below en_rank down one, put ours at en_rank, the name remembered
  lda #9
  sta t9
@mv:
  lda t9
  cmp en_rank
  beq @put
  ldx t9
  dex
  lda at_board
  jsr sv_entry
  lda ptr2
  sta ptr
  lda ptr2+1
  sta ptr+1
  ldx t9
  lda at_board
  jsr sv_entry
  ldy #8
: lda (ptr),y
  sta (ptr2),y
  dey
  bpl :-
  dec t9
  jmp @mv
@put:
  ldx en_rank
  lda at_board
  jsr sv_entry
  ldy #0
: lda en_name,y
  sta sv_name,y           ; the letters' indexes, for next time
  tax
  lda name_tid,x
  sta (ptr2),y
  iny
  cpy #3
  bne :-
  ldx #0
: lda score_d,x
  sta (ptr2),y
  iny
  inx
  cpx #6
  bne :-
  jsr save_write
  ; the table, the new row blinking
  lda #M_TITLE
  sta g_mode
  lda #2
  sta at_st
  lda en_rank
  sta at_hl
  jsr scores_show
  lda #MUS_TITLE
  jmp mus_play

; ---------------- THE END (EASY) ----------------
fin_enter:
  lda #M_FIN
  sta g_mode
  jsr scr_off
  ldx #PIC_THEEND
  jsr pic_load
  lda #0
  sta g_t
  sta g_t+1
  lda #MUS_ALLCLEAR
  jsr mus_play
  TXT 26, 10, w_score, 6
  ldx #5
: lda score_d,x
  sta sc_dig,x
  dex
  bpl :-
  lda #26
  ldy #16
  ldx #6
  jsr num_at
  jmp scr_on
fin_step:
  inc g_t
  bne :+
  inc g_t+1
: jsr pic_tick
  lda g_t+1
  cmp #>900
  bcc :+
  lda g_t
  cmp #<900
  bcs @go
: lda g_t+1
  bne :+
  lda g_t
  cmp #150
  bcc @r
: lda pad_new
  and #BTN_A|BTN_ST
  beq @r
@go:
  jmp after_game
@r:
  rts

; the round's end: after the fifth stage's clear, the throne
round_end:
  lda #MUS_PALACE
  jsr mus_play
  lda #SC_THRONE
  jmp story_enter
; after tearing the contract: the bonus stage (bonus.s), then the next round (EASY: THE END)
tear_next:
  lda #<bonus_enter
  sta far_ptr
  lda #>bonus_enter
  sta far_ptr+1
  lda #4
  jmp far_call

; screen modes' end of frame: nothing more (sprites and the queue are already set)
scr_end:
  rts
