; PETTANTAN! (Famicom) — the main loop: one mode handler a frame.
.segment "FIXED"
main:
  lda #0
  jsr set_bank8
  lda #%10100000
  sta ppu_ctrl
  jsr snd_init
  jsr save_check
  cli                     ; the VRC6 IRQ (picture splits)
  lda #2
  jsr set_bank8
.ifndef NOBOOT              ; the BITBOX boot logo (src/boot.s; a test build without it: ca65 -D NOBOOT)
  jsr boot_run
.endif
  jsr title_enter
.ifdef BONUS_TEST           ; (a test build straight into the bonus stage: ca65 -D BONUS_TEST)
  lda #1
  sta t0
  lda #<game_new_a
  sta far_ptr
  lda #>game_new_a
  sta far_ptr+1
  lda #0
  jsr far_call
.ifdef ROUND_TEST           ; (with -D ROUND_TEST=r: the bonus stage of round r, its dango swaying from round 2)
  lda #ROUND_TEST
  sta g_round
.endif
  lda #<bonus_enter
  sta far_ptr
  lda #>bonus_enter
  sta far_ptr+1
  lda #4
  jsr far_call
.endif
.ifdef STORY_TEST           ; (a test build straight into the throne's choice: ca65 -D STORY_TEST)
  lda #1
  sta t0
  lda #<game_new_a
  sta far_ptr
  lda #>game_new_a
  sta far_ptr+1
  lda #0
  jsr far_call
  lda #2
  jsr set_bank8
  lda #SC_THRONE
  jsr story_enter
.endif
@loop:
  jsr read_pad
  ldx g_mode
  lda mode_bank,x
  jsr set_bank8
  ldx g_mode
  lda mode_lo,x
  sta far_ptr
  lda mode_hi,x
  sta far_ptr+1
  jsr @go
  ldx g_mode
  lda mode_bank,x
  jsr set_bank8
  ldx g_mode
  lda end_lo,x
  sta far_ptr
  lda end_hi,x
  sta far_ptr+1
  jsr @go
  jsr wait_nmi
  jmp @loop
@go:
  jmp (far_ptr)

; far_call: A = bank, far_ptr = routine; back to the caller's bank after
far_call:
  tay
  lda bank8
  pha
  tya
  jsr set_bank8
  jsr @go
  pla
  jmp set_bank8
@go:
  jmp (far_ptr)

; per mode: its bank, its frame and its end of frame
;            TITLE   SELECT  STORY   INTRO   READY   PLAY    DYING   CLEAR   CONT    OVER    ENTRY   PAUSE   BONUS   FIN     TUT
mode_bank: .byte 2,      2,      2,      2,      0,      0,      0,      0,      2,      2,      2,      0,      4,      2,      5
mode_lo:   .byte <title_step, <select_step, <story_step, <intro_step, <ready_step, <play_frame, <dying_step, <clear_step, <bw_step, <bw_step, <entry_step, <pause_step, <bonus_step, <fin_step, <tut_step
mode_hi:   .byte >title_step, >select_step, >story_step, >intro_step, >ready_step, >play_frame, >dying_step, >clear_step, >bw_step, >bw_step, >entry_step, >pause_step, >bonus_step, >fin_step, >tut_step
end_lo:    .byte <scr_end, <scr_end, <scr_end, <scr_end, <frame_end, <frame_end, <frame_end, <frame_end, <scr_end, <scr_end, <scr_end, <frame_end, <bonus_end, <scr_end, <tut_end
end_hi:    .byte >scr_end, >scr_end, >scr_end, >scr_end, >frame_end, >frame_end, >frame_end, >frame_end, >scr_end, >scr_end, >scr_end, >frame_end, >bonus_end, >scr_end, >tut_end

.segment "GAME"
nothing:
  rts
; frame_end: sprites, HUD, animated tiles, boxes — for the modes that show a stage
frame_end:
  lda g_mode
  cmp #M_READY
  bcc @r
  cmp #M_ENTRY
  beq @r
  jsr draw_play
  jsr bg_anim
  jsr hud_update
  jsr box_tick
  ; shake: the background only
  lda #0
  ldy #8
  ldx shake
  beq :+
  lda g_frame
  and #2
  beq :+
  lda #1
  ldy #9
: sta scroll_x
  sty scroll_y
@r:
  rts
