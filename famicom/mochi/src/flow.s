; PETTANTAN! (Famicom) — the modes of a game: stage intro, READY, play, miss, stage clear, continue, game over.
M_TITLE    = 0
M_SELECT   = 1
M_STORY    = 2
M_INTRO    = 3
M_READY    = 4
M_PLAY     = 5
M_DYING    = 6
M_CLEAR    = 7
M_CONTINUE = 8
M_GAMEOVER = 9
M_ENTRY    = 10
M_PAUSE    = 11
M_BONUS    = 12
M_FIN      = 13
; M_TUT = 14: the tutorial (tut.s)

.segment "WRAM"
g_tmode:   .res 1       ; 1: the timer is TIME after a TIME OVER (no bonus for it; the HUD says TIME)
g_tover:   .res 1       ; 1: this miss is a TIME OVER
g_cont:    .res 1       ; continues left
g_conts:   .res 1       ; continues used
cs_sel:    .res 1
clr_t:     .res 2
g_from:    .res 1

.segment "GAME"
; ---------------- banners ----------------
BAN_READY = 0
BAN_HURRY = 1
BAN_CLEAR = 2
BAN_OVER  = 3
BAN_CONT  = 4
BAN_PAUSE = 5
ban_lo: .byte <bx_ready, <bx_hurry, <bx_clear, <bx_over, <bx_cont, <bx_pause
ban_hi: .byte >bx_ready, >bx_hurry, >bx_clear, >bx_over, >bx_cont, >bx_pause
.macro TX s
.repeat .strlen(s), I
  .if .strat(s, I) = 32
    .byte 0
  .elseif .strat(s, I) >= 48 && .strat(s, I) <= 57
    .byte TID_D0 + .strat(s, I) - 48
  .elseif .strat(s, I) >= 65 && .strat(s, I) <= 90
    .byte TID_A + .strat(s, I) - 65
  .elseif .strat(s, I) = 33
    .byte TID_EXCL
  .elseif .strat(s, I) = 63
    .byte TID_QUES
  .elseif .strat(s, I) = 45
    .byte TID_DASH
  .elseif .strat(s, I) = 46
    .byte TID_DOT
  .elseif .strat(s, I) = 62
    .byte TID_GT
  .elseif .strat(s, I) = 61
    .byte TID_EQ
  .elseif .strat(s, I) = 43
    .byte TID_PLUS
  .elseif .strat(s, I) = 44
    .byte TID_COMMA
  .elseif .strat(s, I) = 39
    .byte TID_APOS
  .elseif .strat(s, I) = 58
    .byte TID_COLON
  .elseif .strat(s, I) = 47
    .byte TID_SLASH
  .else
    .byte 0
  .endif
.endrepeat
.endmacro
; (on the play field a box is a panel: its first and last rows are rules, a line of text takes two rows)
bx_ready: .byte 12, 12, 8, 4
  .byte 1, 1, 6
  TX "READY!"
  .byte $FF
bx_hurry: .byte 3, 12, 8, 4
  .byte 1, 1, 6
  TX "HURRY!"
  .byte $FF
bx_clear: .byte 10, 8, 16, 6
  .byte 1, 2, 12
  TX "STAGE CLEAR!"
  .byte $FF
bx_over:  .byte 12, 10, 12, 4
  .byte 1, 1, 9
  TX "GAME OVER"
  .byte $FF
bx_cont:  .byte 9, 8, 16, 10
  .byte 1, 3, 9
  TX "CONTINUE?"
  .byte 7, 4, 3
  TX "YES"
  .byte 7, 10, 2
  TX "NO"
  .byte $FF
bx_pause: .byte 12, 12, 8, 4
  .byte 1, 1, 5
  TX "PAUSE"
  .byte $FF

banner_show:              ; A = BAN_*
  tay
  lda ban_lo,y
  ldx ban_hi,y
  jsr box_open
  bit irq_on              ; on the play field (bands): a solid panel the sprites go behind (hud.s pn_put)
  bpl :+
  lda #TID_PANEL
  sta box_sp
: rts

; ---------------- a new game ----------------
; game_new: A = mode (0 EASY, 1 NORMAL, 2 ARCADE)
game_new:
  sta g_gm
  lda #1
  sta g_round
  lda #0
  sta g_stage
  sta g_conts
  ldx #5
: sta score_d,x
  sta nl_d,x
  dex
  bpl :-
  lda #2
  sta nl_d+1              ; 020000
  ldx #3
  ldy #2                  ; NORMAL: continues (save: grows with plays; at most 2)
  lda g_gm
  bne :+
  ldx #5
: cmp #2
  bne :+
  ldy #0
: stx lives
  sty g_cont
  jsr set_spdi
  jsr hi_load
  rts

set_spdi:                 ; round 1-5 → 0-4, EASY → 5
  lda g_gm
  bne :+
  lda #5
  sta g_spdi
  rts
: lda g_round
  sec
  sbc #1
  cmp #5
  bcc :+
  lda #4
: sta g_spdi
  rts

; the high score shown: the best of this mode's table (save.s)
hi_load:
  lda g_gm
  jsr save_best           ; → sc_dig[0..5]
  ldx #5
: lda sc_dig,x
  sta hi_d,x
  dex
  bpl :-
  rts

.macro SCRCALL r            ; a routine in the SCREENS bank
  lda #<r
  sta far_ptr
  lda #>r
  sta far_ptr+1
  lda #2
  jsr far_call
.endmacro
game_new_a:               ; (from the mode select) t0 = mode
  lda t0
.ifdef STAGE_TEST           ; (test build: ca65 -D STAGE_TEST=n -D ROUND_TEST=r starts there)
  jsr game_new
  lda #STAGE_TEST
  sta g_stage
  lda #ROUND_TEST
  sta g_round
  jmp set_spdi
.else
  jmp game_new
.endif

; stage_enter: the stage on screen with Pyon at the start → READY
stage_enter:
  jsr ppu_off
  lda #0
  sta irq_on
  lda #29                 ; the GAME2 tables at $C000
  jsr set_bankC
  jsr lvl_id               ; (the stage, or the tutorial's lesson)
  jsr load_stage_data
  jsr floor_reach
  jsr lvl_id
  jsr stage_bg
  lda #$80                ; the bands (bands.s)
  sta irq_on
  jsr hud_labels
  ; the mortars' phases
  ldx mal_n
  beq :++
  dex
: lda mal_ph,x
  asl
  asl
  sta mal_c,x
  lda #0
  sta mal_dn,x
  dex
  bpl :-
: ldx #3
  lda #0
: sta spr_sq,x
  dex
  bpl :-
  jsr stage_fresh
  jsr set_spdi
  jsr life_reset
  lda #0
  GF_ZERO
  sta blink_ph
  jsr draw_play
  jsr ppu_on
ready_enter:
  lda #M_READY
  sta g_mode
  lda #0
  sta g_t
  sta g_t+1
  lda #BAN_READY
  jsr banner_show
  rts

ready_step:
  inc g_t
  lda g_t
  cmp #1
  bne :+
  jsr stage_music
: jsr world_tick
  jsr fx_step
  lda g_t
  cmp #71
  bcc :+
  lda #M_PLAY
  sta g_mode
  lda #0
  sta g_t
  jsr box_close
: rts

stage_music:              ; (after a miss in the HURRY!, the song comes back at the HURRY! tempo, as in the arcade)
  ldy g_stage
  lda stage_song,y
  jsr mus_play
  lda g_hurry
  beq :+
  lda #MUS_TEMPO_UP
  jmp mus_tempo
: rts
stage_song: .byte MUS_ST1, MUS_SHRINE, MUS_ST2, MUS_ST3, MUS_PALACE

; ---------------- play ----------------
play_frame:
  ; START pauses
  lda pad_new
  and #BTN_ST
  beq :+
  lda #M_PAUSE
  sta g_mode
  lda #BAN_PAUSE
  jsr banner_show
  jsr mus_pause
  lda #SFX_PAUSE
  jsr sfx
  rts
: jsr play_step
  cmp #1
  bne :+
  jmp die
: cmp #2
  bne :+
  jmp clear_enter
: ; HURRY! banner off after 2 s
  lda box_on
  beq :+
  lda g_t
  inc g_t
  cmp #120
  bcc :+
  jsr box_close
: rts
pause_step:
  lda pad_new
  and #BTN_ST
  beq :+
  lda #M_PLAY
  sta g_mode
  lda #250
  sta g_t                 ; (no HURRY! timer left)
  jsr box_close
  jsr mus_resume
: rts

; ---------------- a miss ----------------
die:
  lda #M_DYING
  sta g_mode
  lda #0
  sta g_t
  sta g_t+1
  jsr mus_stop
  lda #SFX_DIE
  jsr sfx
  lda #<(-768)
  sta p_vy
  lda #>(-768)
  sta p_vy+1
  lda #14
  sta shake
  jmp die_box               ; (the HURRY! banner off; TIME OVER's on)
dying_step:
  inc g_t
  bne :+
  inc g_t+1
: lda g_t
  cmp #81                   ; spin in place first (41-80), then hop and fall off the bottom
  bcc @nf
  lda p_y+1
  cmp #255
  bcs @nf
  ; vy = min(4, vy + 0.2); y += vy
  clc
  lda p_vy
  adc #51
  sta p_vy
  lda p_vy+1
  adc #0
  sta p_vy+1
  bmi :+
  cmp #4
  bcc :+
  lda #4
  sta p_vy+1
  lda #0
  sta p_vy
: clc
  lda p_y
  adc p_vy
  sta p_y
  lda p_y+1
  adc p_vy+1
  ldx p_vy+1                ; (a carry out of a negative vy is just the subtraction; only a falling one overflows)
  bmi :+
  bcc :+
  lda #255
: cmp #255
  bcc :+
  lda #255                  ; (below the screen: not drawn)
: sta p_y+1
@nf:
  lda g_t
  cmp #50
  bne :+
  lda #MUS_MISS
  jsr mus_play
: jsr world_tick
  jsr fx_step
  lda g_t
  cmp #201
  bcc @r
  jsr life_lost             ; (after a TIME OVER: a little TIME)
  lda hud_dirty
  ora #HUD_LIVES
  sta hud_dirty
  lda lives
  bne @again
  lda g_cont
  beq :+
  jmp cont_enter
: jmp over_enter
@again:
  jsr life_reset
  jsr ready_enter
@r:
  rts

; ---------------- stage clear ----------------
clear_enter:
  lda #M_CLEAR
  sta g_mode
  lda #0
  sta g_t
  sta g_t+1
  sta clr_t
  jsr clear_tm              ; (mus_stop; TIME is no bonus)
  lda #SFX_MOON
  jsr sfx
  lda #POP_1000
  sta sc_pop
  lda #PAL_YEL
  sta sc_pal
  lda perch_x
  clc
  adc #12
  sta sc_x
  lda perch_y
  sec
  sbc #24
  sta sc_y
  jsr score_pop
  lda #0
  sta moon_on
  rts
clear_step:
  inc g_t
  bne :+
  inc g_t+1
: jsr world_tick
  jsr fx_step
  lda g_t+1
  bne @late
  lda g_t
  cmp #30
  bne :+
  lda #MUS_CLEAR
  jsr mus_play
  lda #BAN_CLEAR
  jsr banner_show
: lda g_t
  cmp #150
  bne :+
  jsr clear_bonus_text
: lda g_t
  cmp #231
  bcs @late
  rts
@late:
  lda clr_t
  bne @wait
  ; count the bonus into the score, 100 a frame
  lda g_bonus
  ora g_bonus+1
  beq @done
  sec
  lda g_bonus
  sbc #100
  sta g_bonus
  lda g_bonus+1
  sbc #0
  sta g_bonus+1
  lda #100
  sta sc_add
  lda #0
  sta sc_add+1
  jsr score_add
  lda hud_dirty
  ora #HUD_BONUS
  sta hud_dirty
  jsr clear_bonus_text
  lda g_t
  jsr mod3
  bne :+
  lda #SFX_BEAD
  jsr sfx
: rts
@done:
  jmp clear_paid
@wait:
  inc clr_t+1
  lda clr_t+1
  cmp #90
  bcc :+
  jsr box_close
  jmp stage_next
: rts
mod3:
: cmp #3
  bcc :+
  sbc #3
  jmp :-
: cmp #0
  rts

; the bonus is counted in: PAID! over the bonus line, with the seal's thud (the arcade's PAID seal, screens.js drawClear;
; こあ2 2026-12-13「PAIDのスタンプを押すときなどに効果音が欲しい」). In FIXED: the GAME bank has no room.
.segment "FIXED"
clear_paid:
  lda #1
  sta clr_t
  lda #0
  sta clr_t+1
  lda #SFX_STAMP
  jsr sfx
  lda box_ph
  cmp #BOX_SHOWN
  bne @r
  ldy #9
: lda paid_word,y
  sta pn_buf,y
  dey
  bpl :-
  lda #11
  sta pn_col
  lda #10
  sta pn_n
  lda #3
  jmp pn_bput
@r:
  rts
paid_word:
  TX "    PAID! "
.segment "GAME"

; the line under STAGE CLEAR!: BONUS nnnn
clear_bonus_text:
  lda box_ph
  cmp #BOX_SHOWN
  bne @r
  ldy #5
: lda bonus_word,y
  sta pn_buf,y
  dey
  bpl :-
  lda g_bonus
  sta sc_add
  lda g_bonus+1
  sta sc_add+1
  jsr bin_digits
  ldy #2
: lda sc_dig,y
  clc
  adc #TID_D0
  sta pn_buf+4,y          ; after "BONUS "
  iny
  cpy #6
  bne :-
  lda #11
  sta pn_col
  lda #10
  sta pn_n
  lda #3
  jmp pn_bput
@r:
  rts
bonus_word:
  TX "BONUS "

; to the next stage (after the fifth: the throne, the ending choice and the bonus stage — screens.s)
stage_next:
  lda g_stage
  cmp #4
  bcs :+
  inc g_stage
  lda #MUS_START          ; every stage opens with the start jingle, as in the arcade (loadStage)
  jsr mus_play
  SCRCALL intro_enter
  rts
: SCRCALL round_end
  rts

; ---------------- continue ----------------
cont_enter:
  lda #M_CONTINUE
  sta g_mode
  lda #0
  sta g_t
  sta g_t+1
  sta cs_sel
  jsr mus_stop
  lda #BAN_CONT
  jsr banner_show
  rts
cont_step:
  inc g_t
  bne :+
  inc g_t+1
: jsr world_tick
  jsr fx_step
  lda box_ph
  cmp #BOX_SHOWN
  beq :+
  rts
: ; the count 9..0 (one a second)
  lda g_t
  sta m_a
  lda g_t+1
  sta m_a+1
  lda #60
  jsr div16_8
  sta t9                  ; frames into this second
  lda #9
  sec
  sbc m_a
  bcs :+
  jmp @no                 ; count over
: sta t8
  lda t9
  bne :+
  lda m_a
  beq :+
  lda #SFX_TICK
  jsr sfx
: ; the number, CREDIT n and the cursor
  lda t8
  clc
  adc #TID_D0
  sta pn_buf
  lda #15
  sta pn_col
  lda #1
  sta pn_n
  lda #3
  jsr pn_bput
  lda #0
  jsr cont_cursor
  lda #1
  jsr cont_cursor
  ldy #6
: lda credit_word,y
  sta pn_buf,y
  dey
  bpl :-
  lda g_cont
  clc
  adc #TID_D0
  sta pn_buf+7
  lda #12
  sta pn_col
  lda #8
  sta pn_n
  lda #5
  jsr pn_bput
  ; input
  lda g_t+1
  bne :+
  lda g_t
  cmp #21
  bcc @r
: lda pad_new
  and #BTN_L|BTN_R|BTN_U|BTN_D
  beq :+
  lda cs_sel
  eor #1
  sta cs_sel
  lda #SFX_MOVE
  jsr sfx
: lda pad_new
  and #BTN_A|BTN_ST
  beq @r
  lda cs_sel
  bne @no
  ; YES: on from this stage, lives back, the score from 0
  dec g_cont
  inc g_conts
  lda #3
  ldx g_gm
  bne :+
  lda #5
: sta lives
  lda #0
  ldx #5
: sta score_d,x
  sta nl_d,x
  dex
  bpl :-
  lda #2
  sta nl_d+1
  lda #SFX_COIN
  jsr sfx
  jsr box_close
  jsr life_reset
  lda #HUD_SCORE|HUD_LIVES
  ora hud_dirty
  sta hud_dirty
  jmp ready_enter
@no:
  lda #0
  sta g_cont
  jsr box_close
  jmp over_enter
@r:
  rts
credit_word:
  TX "CREDIT "
cont_cursor:              ; A = 0 (YES) / 1 (NO): a '>' always before the chosen one, stepping in and out (2 cells: "> " / " >")
  tay
  lda cur_col,y
  sta pn_col
  lda #2
  sta pn_n
  lda #0
  sta pn_buf
  sta pn_buf+1
  cpy cs_sel
  bne :+
  lda g_t                 ; (g_frame stands still here: it counts only in play)
  lsr
  lsr
  lsr
  lsr
  and #1
  tax
  lda #TID_GT
  sta pn_buf,x
: lda #7
  jmp pn_bput
cur_col: .byte 10, 16       ; the cells before YES (12-14) and NO (18-19)

; ---------------- game over ----------------
over_enter:
  lda #M_GAMEOVER
  sta g_mode
  lda #0
  sta g_t
  sta g_t+1
  lda #MUS_OVER
  jsr mus_play
  lda #BAN_OVER
  jsr banner_show
  rts
over_step:
  inc g_t
  bne :+
  inc g_t+1
: jsr world_tick
  jsr fx_step
  lda g_t+1
  bne :+
  lda g_t
  cmp #61
  bcc @r
  lda pad_new
  and #BTN_A|BTN_ST
  bne :+
  lda g_t
  cmp #255
  bcc @r
: SCRCALL after_game
@r:
  rts

; ---------------- the stage timer and TIME OVER (こあ2 2026-12-13「タイムオーバーで一機失う」; bitbox game.js) ----------------
; in FIXED (the GAME bank is full); called from the GAME bank's play, so it can call the GAME bank's routines
.segment "FIXED"
HURRY_AT    = 1000
TIME_REFILL = 2000
; bonus_tick: the timer counts down 100 every 100 frames; HURRY! (faster yokai, the onibi) at HURRY_AT left; at 0 a
; TIME OVER: carry set (play_step makes it a miss)
bonus_tick:
  lda g_m100              ; g_frame mod 100
  bne @no
  lda g_bonus
  ora g_bonus+1
  beq @no
  sec
  lda g_bonus
  sbc #100
  sta g_bonus
  lda g_bonus+1
  sbc #0
  sta g_bonus+1
  lda hud_dirty
  ora #HUD_BONUS
  sta hud_dirty
  lda g_hurry
  bne @t0
  lda g_bonus+1           ; bonus <= HURRY_AT
  cmp #>HURRY_AT
  bcc @hurry
  bne @t0
  lda #<HURRY_AT
  cmp g_bonus
  bcc @t0
@hurry:
  lda #1
  sta g_hurry
  jsr act_speeds
  jsr onibi_start
  lda #SFX_WARN
  jsr sfx
  lda #MUS_TEMPO_UP
  jsr mus_tempo
  lda #BAN_HURRY
  jsr banner_show
  lda #0
  sta g_t                 ; (the banner's 2 s)
@t0:
  lda g_bonus
  ora g_bonus+1
  bne @no
  lda #1
  sta g_tover
  sec
  rts
@no:
  clc
  rts
; die_box: off with the banner (HURRY!); a TIME OVER puts up its own for the miss
die_box:
  jsr box_close
  lda g_tover
  beq @r
  lda #<bx_tover
  ldx #>bx_tover
  jsr box_open
  bit irq_on
  bpl @r
  lda #TID_PANEL
  sta box_sp
@r:
  rts
bx_tover: .byte 12, 10, 12, 4
  .byte 1, 1, 9
  TX "TIME OVER"
  .byte $FF
; life_lost: one life less; after a TIME OVER the next life (or a continue) gets TIME_REFILL of TIME, at the normal
; speed, and the HUD's BONUS becomes TIME
life_lost:
  lda g_tover
  beq @r
  lda #0
  sta g_tover
  sta g_hurry
  jsr act_speeds
  lda #1
  sta g_tmode
  lda #<TIME_REFILL
  sta g_bonus
  lda #>TIME_REFILL
  sta g_bonus+1
  lda hud_dirty
  ora #HUD_BONUS
  sta hud_dirty
  lda #$20                ; the label (hud.s hud_row2: BONUS at $205A)
  sta ptr+1
  lda #$5A
  sta ptr
  lda #5
  ldy #0
  jsr vb_open
  ldy #0
: lda lbl_time,y
  sta vbuf,x
  inx
  iny
  cpy #5
  bne :-
@r:
  dec lives
  rts
lbl_time: .byte 0
  TX "TIME"
; clear_enter: the music off; TIME left after a TIME OVER is not paid as a bonus
clear_tm:
  jsr mus_stop
  lda g_tmode
  beq :+
  lda #0
  sta g_bonus
  sta g_bonus+1
: rts
.segment "GAME"
