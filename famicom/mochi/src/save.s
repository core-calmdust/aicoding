; PETTANTAN! (Famicom) — the battery-backed save: BEST 10 per mode, the last name, games played.
.segment "SAVE"
sv_magic:  .res 4
sv_best:   .res 3 * 10 * 6   ; per mode: 10 x (3 name chars + 3 bytes BCD score)
sv_name:   .res 3
sv_plays:  .res 1
sv_sum:    .res 1

.segment "GAME"
; save_best: A = mode → sc_dig[0..5] = its best score (default table if no save)
save_best:
  lda #0
  sta sc_dig
  sta sc_dig+2
  sta sc_dig+3
  sta sc_dig+4
  sta sc_dig+5
  lda #3
  sta sc_dig+1
  rts
after_game:
  ; name entry and the tables come with screens.s; back to a new game for now
  lda #1
  jsr game_new
  jmp intro_enter
