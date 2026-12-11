; PETTANTAN! (Famicom) — the main loop: one mode handler a frame.
.segment "FIXED"
main:
  lda #0
  jsr set_bank8
  lda #%10100000
  sta ppu_ctrl
  jsr snd_init
  lda #1
  jsr game_new
  jsr intro_enter
@loop:
  jsr read_pad
  lda g_mode
  asl
  tax
  lda mode_tbl,x
  sta far_ptr
  lda mode_tbl+1,x
  sta far_ptr+1
  jsr @go
  jsr frame_end
  jsr wait_nmi
  jmp @loop
@go:
  jmp (far_ptr)

.segment "GAME"
mode_tbl:
  .word nothing, nothing, nothing, intro_step, ready_step, play_frame, dying_step, clear_step
  .word cont_step, over_step, nothing, pause_step, nothing, nothing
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
