; PETTANTAN! (Famicom) — the screens around the play: stage intro, title, story, select, name entry, tables.
.segment "GAME"
; intro_screen: (rendering off) STAGE n and its name on black, with the stage's font bank
intro_screen:
  jsr oam_clear
  lda g_stage
  jsr stage_bg_banks
  ; clear the nametable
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
  ; palette 3 everywhere ($FF attributes)
  lda #$23
  sta PPUADDR
  lda #$C0
  sta PPUADDR
  ldx #64
  lda #$FF
: sta PPUDATA
  dex
  bne :-
  lda #$21
  sta PPUADDR
  lda #$AC
  sta PPUADDR
  ldx #0
: lda stage_word,x
  sta PPUDATA
  inx
  cpx #6
  bne :-
  lda g_stage
  clc
  adc #TID_D1
  sta PPUDATA
  lda #0
  sta scroll_x
  lda #8
  sta scroll_y
  rts
stage_word:
  TX "STAGE "

; round_end: after the fifth stage — for now straight on to the next round
round_end:
  inc g_round
  lda #0
  sta g_stage
  jsr set_spdi
  jmp intro_enter
