; PETTANTAN! (Famicom) — the tutorial (こあ 2026-12-12「ファミコン版：チュートリアルステージはつけれないですか」): the arcade's
; ten short lessons (bitbox/games/mochi TUT), each a small level on its theme stage's tiles with a caption band under the
; HUD that says what to do. A lesson is done by its goal (every dango / a hop over the tanuki / a kick / the Moon Mochi):
; GREAT!, a short pause, the next lesson. A miss costs nothing: the lesson starts again. After the tenth, TUTORIAL
; CLEAR!, the closing line in the band, and the mode select on NORMAL.
; The mode M_TUT runs in bank 5 and plays through the game's own routines (GAME, bank 0) by gcall; around the frame's
; end it stands in for the mode the game would be in (READY, PLAY, DYING, PAUSE, CLEAR) so that the drawing is theirs.
M_TUT = 14
TS_READY = 0
TS_PLAY  = 1
TS_DIE   = 2
TS_PAUSE = 3
TS_OK    = 4
TS_CLEAR = 5
TU_N     = 10
TU_READY_T = 40           ; frames before Pyon may move (the arcade's lesson start: no READY!)
TU_OK_T    = 75           ; GREAT! to the next lesson
TU_DIE_T   = 130          ; a miss to the lesson again
TU_FIN_T   = 250          ; TUTORIAL CLEAR! to the mode select

.segment "ZEROPAGE"
ptr3:     .res 2          ; the caption's words
.segment "WRAM"
g_tut:    .res 1          ; 0: not in the tutorial; else the lesson (1-10)
cap_bk:   .res 3          ; the caption's glyph banks (R0-R2 above the first split; core.s NMI)
tu_st:    .res 1
tu_t:     .res 1
tu_row:   .res 1          ; the closing line: the next band row to clear, then where in its runs
tu_rp:    .res 1
tu_fin:   .res 1
tu_ret:   .res 1          ; the mode select's row on the way back (+1; 0: its own choice)
gc_a:     .res 1

.segment "FIXED"
; gcall: far_ptr = a routine of the GAME bank, gc_a = its A (X and Y pass through); its A comes back
gcall:
  lda bank8
  pha
  lda #0
  jsr set_bank8
  lda gc_a
  jsr @go
  sta t11
  pla
  jsr set_bank8
  lda t11
  rts
@go:
  jmp (far_ptr)
; tut_hud: (hud_labels of a lesson, rendering off) the caption band and the HUD
tut_hud:
  lda #<tut_band
  sta far_ptr
  lda #>tut_band
  sta far_ptr+1
  lda #5
  jmp farcall
; the panels (read by box_tick with the GAME bank in: here in the fixed bank)
bx_great: .byte 12, 12, 8, 4
  .byte 1, 1, 6
  TX "GREAT!"
  .byte $FF
bx_tclear: .byte 11, 6, 20, 4     ; (rows 11-14: under the band, over Pyon at the Moon Mochi on row 17)
  .byte 1, 2, 15
  TX "TUTORIAL CLEAR!"
  .byte $FF

.macro GC r
  lda #<r
  sta far_ptr
  lda #>r
  sta far_ptr+1
  jsr gcall
.endmacro
.macro GCA r, v
  lda #v
  sta gc_a
  GC r
.endmacro

.segment "TUT"
; tut_start: (the mode select, A / START on TUTORIAL) a game on EASY's gentle yokai, lesson 1
tut_start:
  GCA game_new, 0
  lda #1
  sta g_tut
  lda #MUS_ST1
  jsr mus_play
; tut_load: lesson g_tut on screen (again after a miss)
tut_load:
  GC stage_enter          ; (READY: its banner not shown, the mode taken over below)
  lda #0
  sta box_on
  sta box_ph
  sta tu_st
  sta tu_t
  sta tu_fin
  sta hud_dirty
  lda #M_TUT
  sta g_mode
  lda #2                  ; no fruit
  sta items_sh
  ; Kurobane only in the last lesson, and he never throws there
  lda g_tut
  cmp #TU_N
  beq :+
  lda #TG_GONE
  sta tg_st
  bne :++
: lda #$FF
  sta tg_next
  sta tg_next+1
: ; the oni comes out after a second (the arcade's oniWait)
  ldx #NA-1
: lda e_type,x
  cmp #A_ONI
  bne :+
  lda #60
  sta e_wl,x
  lda #0
  sta e_wh,x
: dex
  bpl :--
  rts

; tut_band: (rendering off, from stage_enter's hud_labels) the caption's banks, the band and the HUD
tut_band:
  ldx g_tut
  dex
  stx t0
  txa
  asl
  adc t0
  tay                     ; (lesson - 1) * 3
  ldx #0
: lda g_lang
  bne :+
  lda cap_bk_ja,y
  bne :++
: lda cap_bk_en,y
: sta cap_bk,x
  iny
  inx
  cpx #3
  bne :---
  ; the band: rows 3 .. cap - 2 blank, the rule at cap - 1 (R3: under the split it is the same tile)
  ldx g_tut
  lda capr_tab,x
  sta t5
  lda #3
  sta t4
@row:
  lda t4
  jsr tu_rowaddr
  lda #0
  ldx t4
  inx
  cpx t5
  bne :+
  lda #TID_BOX+1
: ldy #31
: sta (ptr2),y
  sta PPUDATA
  dey
  bpl :-
  inc t4
  lda t4
  cmp t5
  bne @row
  ; the words
  ldx g_tut
  dex
  lda g_lang
  bne :+
  lda cap_lo_ja,x
  ldy cap_hi_ja,x
  jmp :++
: lda cap_lo_en,x
  ldy cap_hi_en,x
: sta ptr3
  sty ptr3+1
  ldy #0
@run:
  lda (ptr3),y
  cmp #$FF
  beq @hud
  jsr tu_runaddr          ; → PPU address set, ptr2 = its place in nt_copy, t6 = n, Y on the tiles
: lda (ptr3),y
  sta PPUDATA
  sty t7
  ldy #0
  sta (ptr2),y
  inc ptr2
  bne :+
  inc ptr2+1
: ldy t7
  iny
  dec t6
  bne :--
  jmp @run
@hud:
  ; NT row 2: TUTORIAL ... LESSON; NT row 3: the progress bar ... n / 10
  lda #$20
  sta PPUADDR
  lda #$40
  sta PPUADDR
  ldx #0
: lda tu_hud1,x
  sta PPUDATA
  inx
  cpx #32
  bne :-
  lda #0                  ; columns 0-1
  sta PPUDATA
  sta PPUDATA
  ldx #1
: lda #TID_BOX+5          ; columns 2-11: the lessons done solid, the rest a line
  cpx g_tut
  bcc :+
  lda #TID_BOX+1
: sta PPUDATA
  inx
  cpx #TU_N+1
  bne :--
  ldx #14                 ; columns 12-25
  lda #0
: sta PPUDATA
  dex
  bne :-
  lda g_tut               ; columns 26-31: nn/10 under LESSON
  cmp #TU_N
  bcc :+
  lda #TID_D1
  sta PPUDATA
  lda #TID_D0
  bne :++
: lda #0
  sta PPUDATA
  lda g_tut
  clc
  adc #TID_D0
: sta PPUDATA
  lda #TID_SLASH
  sta PPUDATA
  lda #TID_D1
  sta PPUDATA
  lda #TID_D0
  sta PPUDATA
  lda #0
  sta PPUDATA
  rts
tu_hud1:
  .byte 0, 0
  TX "TUTORIAL"
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  TX "LESSON"
  .byte 0
; tu_rowaddr: A = screen row (above the first split: NT row + 1) → PPU address set, ptr2 = its place in nt_copy
tu_rowaddr:
  clc
  adc #1
  sta ptr2
  lda #0
  asl ptr2
  asl ptr2
  asl ptr2
  asl ptr2
  rol
  asl ptr2
  rol
  sta ptr2+1
  ldx nmi_mode            ; (rendering off: the PPU's address too)
  bne :+
  ora #$20
  sta PPUADDR
  lda ptr2
  sta PPUADDR
: lda ptr2
  clc
  adc #<nt_copy
  sta ptr2
  lda ptr2+1
  adc #>nt_copy
  sta ptr2+1
  rts
; tu_runaddr: (ptr3),y = row, column, n → the PPU address, ptr2 (nt_copy), ptr (the PPU address), t6 = n; Y past them
tu_runaddr:
  sty t7
  jsr tu_rowaddr
  ldy t7
  iny
  lda (ptr3),y            ; the column
  sta t8
  clc
  adc ptr2
  sta ptr2
  bcc :+
  inc ptr2+1
: lda ptr2                ; the PPU address again from the copy's place
  sec
  sbc #<nt_copy
  sta ptr
  lda ptr2+1
  sbc #>nt_copy
  ora #$20
  sta ptr+1
  lda nmi_mode            ; (rendering off: straight to the PPU)
  bne :+
  lda ptr+1
  sta PPUADDR
  lda ptr
  sta PPUADDR
: iny
  lda (ptr3),y
  sta t6
  iny
  rts

; ---------------- the mode's frame ----------------
tut_step:
  ldx tu_st
  lda tu_lo,x
  sta ptr3
  lda tu_hi,x
  sta ptr3+1
  jmp (ptr3)
tu_lo: .byte <tu_ready, <tu_play, <tu_die, <tu_pause, <tu_ok, <tu_clear
tu_hi: .byte >tu_ready, >tu_play, >tu_die, >tu_pause, >tu_ok, >tu_clear
; the mode the game's drawing sees for each state
tu_mode: .byte M_READY, M_PLAY, M_DYING, M_PAUSE, M_PLAY, M_CLEAR
tut_end:
  lda #0                  ; (the score is not on this HUD)
  sta hud_dirty
  ldx tu_st
  lda tu_mode,x
  sta g_mode
  GC frame_end
  lda #M_TUT
  sta g_mode
  rts

tu_ready:
  inc tu_t
  GC world_tick
  GC fx_step
  lda tu_t
  cmp #TU_READY_T
  bcc :+
  lda #TS_PLAY
  sta tu_st
: rts

tu_play:
  lda pad_new
  and #BTN_ST
  beq :+
  lda #TS_PAUSE
  sta tu_st
  GCA banner_show, BAN_PAUSE
  jsr mus_pause
  lda #SFX_PAUSE
  jmp sfx
: GC play_step
  cmp #1
  bne :+
  ; a miss: the yokai's hit as in the game, but the song plays on and no life goes
  lda #TS_DIE
  sta tu_st
  lda #0
  sta g_t
  sta g_t+1
  lda #SFX_DIE
  jsr sfx
  lda #<(-768)
  sta p_vy
  lda #>(-768)
  sta p_vy+1
  lda #14
  sta shake
  GC box_close
  rts
: cmp #2
  bne :+
  jmp tu_clear_enter      ; the Moon Mochi (the last lesson)
: ; this lesson's goal
  ldx g_tut
  lda tu_goal-1,x
  beq @dango
  cmp #1
  beq @hop
  ; kick: a yokai knocked off
  ldx #NA-1
: lda e_type,x
  beq :+
  lda e_st,x
  cmp #ES_KICK
  beq @ok
: dex
  bpl :--
  rts
@hop:                     ; over a yokai (jump_over marks it)
  ldx #NA-1
: lda e_type,x
  beq :+
  lda e_over,x
  bne @ok
: dex
  bpl :--
  rts
@dango:
  lda dg_left
  beq @ok
  rts
@ok:
  lda g_tut
  cmp #TU_N
  bne :+
  rts                     ; (the last lesson ends on the Moon Mochi)
: lda #TS_OK
  sta tu_st
  lda #0
  sta tu_t
  lda #SFX_ONEUP
  jsr sfx
  lda #255                ; safe while it shows
  sta p_inv
  lda #<bx_great
  sta gc_a
  ldx #>bx_great
  GC box_open
  lda #TID_PANEL
  sta box_sp
  rts
; per lesson: 0 every dango, 1 a hop, 2 a kick (the last: the Moon Mochi)
tu_goal: .byte 0, 0, 0, 0, 0, 0, 1, 2, 0, 0

tu_ok:
  GC play_step
  inc tu_t
  lda tu_t
  cmp #TU_OK_T
  bcc :+
  GC box_close
  inc g_tut
  jmp tut_load
: rts

tu_die:
  lda g_t                 ; (dying_step's miss jingle at 50: not in a lesson)
  cmp #49
  bne :+
  inc g_t
: GC dying_step
  lda g_t
  cmp #TU_DIE_T
  bcc :+
  jmp tut_load
: rts

tu_pause:
  lda pad_new
  and #BTN_ST
  beq :+
  lda #TS_PLAY
  sta tu_st
  GC box_close
  jmp mus_resume
: lda pad_new
  and #BTN_SEL            ; SELECT: out of the tutorial, back to the mode select on TUTORIAL
  beq :+
  lda #SFX_SELECT
  jsr sfx
  lda #4
  jmp tu_exit
: rts

tu_clear_enter:
  lda #TS_CLEAR
  sta tu_st
  lda #0
  sta tu_t
  sta moon_on
  sta p_inv
  jsr mus_stop
  lda #SFX_MOON
  jmp sfx
tu_clear:
  inc tu_t
  GC world_tick
  GC fx_step
  lda tu_t
  cmp #30
  bne :+
  lda #MUS_CLEAR
  jsr mus_play
  lda #<bx_tclear
  sta gc_a
  ldx #>bx_tclear
  GC box_open
  lda #TID_PANEL
  sta box_sp
: lda tu_t
  cmp #90
  bne :+
  lda #1                  ; the closing line in the band
  sta tu_fin
  lda #4
  sta tu_row
  lda #0
  sta tu_rp
: jsr tu_fin_step
  lda tu_t
  cmp #TU_FIN_T
  bcc :+
  lda #1                  ; done once: the mode select no longer opens on TUTORIAL
  sta sv_tut
  lda #2
  jmp tu_exit
: rts
; tu_fin_step: one piece of the closing line a frame (a band row cleared, then a run of its words)
tu_fin_step:
  lda tu_fin
  bne :+
  rts
: ldx g_tut
  lda capr_tab,x
  sec
  sbc #1
  cmp tu_row
  beq @runs
  lda tu_row
  inc tu_row
  jsr tu_rowaddr
  lda ptr2
  sec
  sbc #<nt_copy
  sta ptr
  lda ptr2+1
  sbc #>nt_copy
  ora #$20
  sta ptr+1
  lda #32
  ldy #0
  jsr vb_open
  ldy #32
  lda #0
: sta vbuf,x
  inx
  dey
  bne :-
  rts
@runs:
  lda g_lang
  bne :+
  lda #<fin_ja
  ldy #>fin_ja
  jmp :++
: lda #<fin_en
  ldy #>fin_en
: sta ptr3
  sty ptr3+1
  ldy tu_rp
  lda (ptr3),y
  cmp #$FF
  bne :+
  lda #0
  sta tu_fin
  rts
: jsr tu_runaddr
  sty tu_rp
  lda t6
  ldy #0
  jsr vb_open
  ldy tu_rp
: lda (ptr3),y
  sta vbuf,x
  inx
  iny
  dec t6
  bne :-
  sty tu_rp
  rts

; tu_exit: A = the mode select's row + 1; out of the tutorial
tu_exit:
  sta tu_ret
  lda #0
  sta g_tut
  jsr mus_stop
  lda #MUS_TITLE
  jsr mus_play
  lda #<select_enter
  sta far_ptr
  lda #>select_enter
  sta far_ptr+1
  lda #2
  jmp far_call
