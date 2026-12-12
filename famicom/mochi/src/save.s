; PETTANTAN! (Famicom) — the battery-backed save: BEST 10 per mode, the last name, games played, the language.
.segment "SAVE"
sv_magic:  .res 4
sv_best:   .res 3 * 10 * 9   ; per mode (EASY, NORMAL, ARCADE): 10 x (3 name tiles + 6 score digits)
sv_name:   .res 3
sv_plays:  .res 1
sv_gm:     .res 1
sv_lang:   .res 1
sv_sum:    .res 1
SV_LEN = sv_sum - sv_best
sv_tut:    .res 1          ; the tutorial done once (after the sum: an older save keeps its tables)

.segment "FIXED"
; sv_entry: A = mode, X = rank → ptr2 = the entry
sv_entry:
  sta t0
  txa
  sta t1
  asl
  asl
  asl
  clc
  adc t1                  ; x 9
  sta ptr2
  lda t0                  ; + mode * 90
  asl
  sta t1
  asl
  asl
  asl
  clc
  adc t1                  ; x 18
  sta t1
  asl
  asl
  clc
  adc t1                  ; x 90
  clc
  adc ptr2
  clc
  adc #<sv_best
  sta ptr2
  lda #>sv_best
  adc #0
  sta ptr2+1
  rts
; save_best / best_of: A = mode → sc_dig[0..5] = its best score
save_best:
best_of:
  ldx #0
  jsr sv_entry
  ldy #3
  ldx #0
: lda (ptr2),y
  sta sc_dig,x
  iny
  inx
  cpx #6
  bne :-
  rts
; save_check: at power on — a bad magic or checksum: the default tables
save_check:
  ldx #3
: lda sv_magic,x
  cmp magic,x
  bne save_init
  dex
  bpl :-
  jsr sv_sumof
  cmp sv_sum
  bne save_init
  lda sv_lang
  sta g_lang
  rts
save_init:
  ldx #89
: lda def_best,x
  sta sv_best,x
  sta sv_best+90,x
  sta sv_best+180,x
  dex
  bpl :-
  lda #0                  ; AAA (letter indexes)
  sta sv_name
  sta sv_name+1
  sta sv_name+2
  sta sv_plays
  sta sv_lang
  sta g_lang
  sta sv_tut
  lda #1
  sta sv_gm
  ldx #3
: lda magic,x
  sta sv_magic,x
  dex
  bpl :-
save_write:
  lda g_lang
  sta sv_lang
  jsr sv_sumof
  sta sv_sum
  rts
sv_sumof:
  lda #$5A
  ldx #0
: clc
  adc sv_best,x
  eor #$A5
  inx
  bne :-
  ldx #SV_LEN - 256
: clc
  adc sv_best+255,x
  dex
  bne :-
  rts
magic: .byte "PTN1"
.macro BEST n0, n1, n2, d
  .byte TID_A + n0 - 65, TID_A + n1 - 65, TID_A + n2 - 65
  .byte (d / 100000) .mod 10, (d / 10000) .mod 10, (d / 1000) .mod 10, (d / 100) .mod 10, (d / 10) .mod 10, d .mod 10
.endmacro
def_best:
  BEST 'P','Y','N', 30000
  BEST 'K','R','B', 25000
  BEST 'M','O','C', 20000
  BEST 'D','N','G', 15000
  BEST 'U','S','A', 10000
  BEST 'T','S','K', 8000
  BEST 'K','A','G', 6000
  BEST 'N','Y','A', 4000
  BEST 'B','I','T', 2000
  BEST 'B','O','X', 1000
