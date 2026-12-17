; GHOST TRAIN (PC Engine): THE END's frame (end.c, bank 30): the stream (te_decode: its sprites, the place of its BAT
; changes), the frame's BAT words (te_words: the sweep's letters, the lamps' flicker, the stream's changes; T_PHASE 0:
; those in the fireworks' rows into the shadow, 1: to the BAT unless the fireworks have the cell this frame), the
; and the bulbs' entries (te_bulbs: T_CHASE); the sprite table: endc.s. claude/pce-ghost-spec.md §6.13.
.include "build/end.inc"
.include "src/endk.inc"
; (its work bytes: in RAM the game makes again, end.h)
w_a = base_pal + 106          ; put: the address, the word
w_v = base_pal + 108
w_r = base_pal + 110
w_c = base_pal + 111
w_k = base_pal + 112
w_n = base_pal + 114          ; a list's entries left
w_i = base_pal + 115          ; a loop's count
w_o = base_pal + 116          ; the flicker's look (2, 4)

; the next byte at P (its flags: the byte's)
.macro getbm
  lda (P)
  inc P
  bne .Lgb\@
  inc P+1
.Lgb\@:
  ora #0
.endm
.section .rom_bank30,"ax",@progbits
P = mos8(__rc2)       ; the data pointer
TPC: te_pc
R40LO:
.irp r, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17
  .byte (40 * \r) & 255
.endr
R40HI:
.irp r, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17
  .byte (40 * \r) >> 8
.endr

; end.bin's bank A mapped at 0x6000 (its page first); P = 0x6000 + (X | Y << 8)
at:
  stx P
  pha
  tya
  clc
  adc #$60
  sta P+1
  pla
  asl a
  tax
  lda T_SPL,x
  cmp #$FF
  beq 1f
  sta cur_page
  tay
  sta $FFF0,y
1:
  lda T_SPL+1,x
  tam #8
  rts
; the next byte at P
getb:
  lda (P)
  inc P
  bne 1f
  inc P+1
1:
  ora #0                ; (its flags: the byte's)
  rts
; the next word at P → w_v
getv:
  getbm
  sta w_v
  getbm
  sta w_v+1
  rts
getw:
  getbm
  sta w_a
  getbm
  sta w_a+1
  rts

; the BAT word w_v at w_a (T_PHASE: 0 the shadow, 1 the BAT)
put:
  lda w_a+1
  sta w_r
  lda w_a
  asl a
  rol w_r
  asl a
  rol w_r
  lda w_a
  and #63
  sta w_c
  lda w_r
  cmp #18
  bcs 5f
  lda w_c
  cmp #40
  bcs 5f
  ldx w_r
  lda R40LO,x
  clc
  adc w_c
  sta w_k
  lda R40HI,x
  adc #0
  sta w_k+1
  ; (the map's cell: FW_MAP + k)
  lda w_k
  clc
  adc #<FW_MAP
  sta mos8(__rc8)
  lda w_k+1
  adc #>FW_MAP
  sta mos8(__rc9)
  lda T_PHASE
  bne 3f
  ; the shadow, and the map: an empty word 255, any other 254 (a spark on it now: the blank puts it back)
  lda w_v
  eor #<TE_EMPTY
  ora w_v+1
  beq 1f
  lda #254
  bra 2f
1:
  lda #255
2:
  sta (mos8(__rc8))
  lda w_k
  clc
  adc #<TE_SHADOW
  tax
  lda w_k+1
  adc #>TE_SHADOW
  bra wr
3:
  ; a spark's cell this frame (FW_MAP under 254): left alone
  lda (mos8(__rc8))
  cmp #254
  bcc 9f
  bra 6f
5:
  lda T_PHASE
  beq 9f
6:
  ldx w_a
  lda w_a+1
wr:
  ldy #0
  sty vdc_ar
  st0 #0
  stx $0002
  sta $0003
  ldy #2
  sty vdc_ar
  st0 #2
  lda w_v
  sta $0002
  lda w_v+1
  sta $0003
9:
  rts

; the frame's BAT words
.global te_words
te_words:
  ; the sweep (game.js bulbSign): the letter hot before back to its plain look, this frame's to its hot one
  lda T_HOT1
  cmp T_HOT
  beq 2f
  lda T_HOT
  cmp #255
  beq 1f
  ldx #4
  jsr letter
1:
  lda T_HOT1
  cmp #255
  beq 2f
  ldx #2
  jsr letter
2:
  ; the lamps' flicker (game.js: the glow's dither 3 + ((t >> 3) + i) % 2, lamp i on from s = 34 + 14 i; the port's:
  ; lamp i at t − i, so the lamps' words are spread over the frames): at s and each 8 frames
  lda #TE_FL_B
  ldx #<TE_FL_O
  ldy #>TE_FL_O
  jsr at
  stz w_i
  lda #34
  sta w_k
3:
  getbm
  sta w_n
  ; t ≥ s and (t & 7 == 0 or t == s)
  lda T_T+1
  bne 4f
  lda T_T
  cmp w_k
  bcc 7f
  beq 5f
4:
  lda T_T
  sec
  sbc w_i
  and #7
  bne 7f
5:
  ; its look: (((t − i) >> 3) + i) & 1
  lda T_T
  sec
  sbc w_i
  lsr a
  lsr a
  lsr a
  eor w_i
  and #1
  asl a
  clc
  adc #2
  sta w_o
  lda w_n
  beq 8f
6:
  jsr getw
  getbm
  sta w_v
  getbm
  sta w_v+1
  lda w_o
  cmp #2
  beq 1f
  jsr getv
  bra 2f
1:
  getbm
  getbm
2:
  jsr put
  dec w_n
  bne 6b
  bra 8f
7:
  ; (skipped: n × 6 bytes)
  lda w_n
  beq 8f
  asl a
  clc
  adc w_n
  asl a
  bcc 1f
  inc P+1
1:
  clc
  adc P
  sta P
  bcc 8f
  inc P+1
8:
  lda w_k
  clc
  adc #14
  sta w_k
  inc w_i
  lda w_i
  cmp #6
  beq 1f
  jmp 3b
1:
  ; the stream's changes: n × (the address's step (255: the address), the word)
  lda T_BB
  ldx T_BO
  ldy T_BO+1
  jsr at
  getbm
  sta w_n
  stz w_a
  stz w_a+1
  lda w_n
  beq 9f
1:
  getbm
  cmp #255
  bne 2f
  jsr getw
  bra 3f
2:
  clc
  adc w_a
  sta w_a
  bcc 3f
  inc w_a+1
3:
  jsr getv
  jsr put
  dec w_n
  bne 1b
9:
  rts

; letter A's words: n × (the address, hot, plain); X: 2 hot, 4 plain
letter:
  stx w_o
  sta w_i
  lda #TE_SW_B
  ldx #<TE_SW_O
  ldy #>TE_SW_O
  jsr at
1:
  getbm
  sta w_n
  lda w_i
  beq 2f
  dec w_i
  ; (another letter: past its n × 6)
  lda w_n
  asl a
  clc
  adc w_n
  asl a
  bcc 3f
  inc P+1
3:
  clc
  adc P
  sta P
  bcc 1b
  inc P+1
  bra 1b
2:
  lda w_n
  beq 9f
4:
  jsr getw
  lda w_o
  cmp #2
  bne 5f
  jsr getv
  getbm
  getbm
  bra 6f
5:
  getbm
  getbm
  jsr getv
6:
  jsr put
  dec w_n
  bne 4b
9:
  rts

; the stream's frame T_ST: its sprites (T_PREV), the place of its BAT changes (T_BB, T_BO), the riders (T_GI)
.global te_decode
te_decode:
  jsr pcat
  lda (P)
  cmp #$FF
  bne 1f
  inc T_PC
  jsr pcpo
  jsr pcat
1:
  lda T_PC
  asl a
  adc T_PC
  tax
  lda TPC,x
  sta T_BB
  lda T_PO
  sta T_BO
  lda T_PO+1
  sta T_BO+1
  ; (past the changes)
  getbm
  sta w_n
  beq 3f
2:
  getbm
  cmp #255
  bne 1f
  getbm
  getbm
1:
  getbm
  getbm
  dec w_n
  bne 2b
3:
  ; the sprites: n × (0xFF, x (2), y, look; or the move (dx + 8) << 4 | (dy + 8))
  getbm
  sta T_NS
  sta w_n
  ldx #0
  lda w_n
  bne .Lj396
  jmp 6f
.Lj396:
4:
  phx
  getbm
  plx
  cmp #$FF
  bne 5f
  phx
  getbm
  plx
  sta T_PREV,x
  phx
  getbm
  plx
  sta T_PREV+1,x
  phx
  getbm
  plx
  sta T_PREV+2,x
  phx
  getbm
  plx
  sta T_PREV+3,x
  bra 7f
5:
  sta w_c
  and #15
  sec
  sbc #8
  clc
  adc T_PREV+2,x
  sta T_PREV+2,x
  lda w_c
  lsr a
  lsr a
  lsr a
  lsr a
  sec
  sbc #8
  sta w_c                  ; (dx: −8 .. 7)
  clc
  adc T_PREV,x
  sta T_PREV,x
  lda w_c
  bmi 1f
  lda #0
  bra 2f
1:
  lda #$FF
2:
  adc T_PREV+1,x
  sta T_PREV+1,x
7:
  inx
  inx
  inx
  inx
  dec w_n
  beq .Lj454
  jmp 4b
.Lj454:
6:
  getbm
  sta T_GI
  lda P
  sta T_PO
  lda P+1
  sec
  sbc #$60
  sta T_PO+1
  ; the next frame (past 180: 149 again)
  inc T_ST
  lda T_ST
  cmp #181
  bne 9f
  lda #149
  sta T_ST
  lda #TE_LOOPP
  sta T_PC
  jsr pcpo
  lda T_PO
  clc
  adc #<TE_LOOPO
  sta T_PO
  lda T_PO+1
  adc #>TE_LOOPO
  sta T_PO+1
9:
  rts
; the piece's start (T_PO)
pcpo:
  lda T_PC
  asl a
  adc T_PC
  tax
  lda TPC+1,x
  sta T_PO
  lda TPC+2,x
  sta T_PO+1
  rts
; the piece mapped, P at T_PO
pcat:
  lda T_PC
  asl a
  adc T_PC
  tax
  lda TPC,x
  ldx T_PO
  ldy T_PO+1
  jmp at

; the bulbs' entries (game.js bulbSign: bulb k on when (k + (t >> 2)) % 3 != 0): each class c of the crosses (0-2) and
; the centres (3-5) on when (c % 3 + T_CHASE) % 3 != 0 ('l' / 'D'), else 'd'
.global te_bulbs
te_bulbs:
  lda #TE_BL_B
  ldx #<TE_BL_O
  ldy #>TE_BL_O
  jsr at
  stz w_i
1:
  lda w_i
  cmp #3
  bcc 2f
  sbc #3
2:
  clc
  adc T_CHASE
  ; on unless 0 or 3
  ldx #<TE_BUL_O
  ldy #>TE_BUL_O
  cmp #0
  beq 3f
  cmp #3
  beq 3f
  ldx #<TE_BUL_L
  ldy #>TE_BUL_L
  lda w_i
  cmp #3
  bcc 3f
  ldx #<TE_BUL_D
  ldy #>TE_BUL_D
3:
  stx w_v
  sty w_v+1
  getbm
  sta w_n
  beq 5f
4:
  jsr getw
  sei
  lda w_a
  sta $0402
  lda w_a+1
  sta $0403
  lda w_v
  sta $0404
  lda w_v+1
  sta $0405
  cli
  dec w_n
  bne 4b
5:
  inc w_i
  lda w_i
  cmp #6
  bne 1b
  rts
