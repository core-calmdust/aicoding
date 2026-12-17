; GHOST TRAIN (PC Engine): THE END's sprite table (end.c, bank 4): te_spr (the ticket, the stream's sprites with the
; riders' bob, the rockets), te_fill (the rest empty). claude/pce-ghost-spec.md §6.13.
.include "build/end.inc"
.include "src/endk.inc"
; (its work bytes: in RAM the game makes again, end.h)
w_a = om + 240
w_v = om + 242
w_r = om + 244
w_c = om + 245
w_k = om + 246
w_n = om + 248
w_i = om + 249
s_x = om + 250          ; spr: a sprite's x, y, pattern, attributes
s_y = om + 252
s_p = om + 254
s_at = o0 + 508
s_g0 = o0 + 510         ; the riders: first, past the last, the next one's bob index
s_g1 = o0 + 511
s_j = base_pal + 122
s_k = base_pal + 123

; the next byte at P (its flags: the byte's)
.macro getbm
  lda (P)
  inc P
  bne .Lgb\@
  inc P+1
.Lgb\@:
  ora #0
.endm
.section .rom_bank4,"ax",@progbits
P = mos8(__rc2)
TBOBO: te_bobo
TTKX: te_tkx
BTW: .word T_BT0, T_BT1, T_BT2, T_BT3, T_BT4
getb:
  lda (P)
  inc P
  bne 1f
  inc P+1
1:
  ora #0                ; (its flags: the byte's)
  rts

; a sprite (s_y, s_x, s_p, s_at) into the table, while there is room
spr:
  lda T_NSPR
  cmp #64
  bcs 9f
  inc T_NSPR
  lda s_y
  sta $0002
  lda s_y+1
  sta $0003
  lda s_x
  sta $0002
  lda s_x+1
  sta $0003
  lda s_p
  sta $0002
  lda s_p+1
  sta $0003
  lda s_at
  sta $0002
  lda s_at+1
  sta $0003
9:
  rts

; the sprite table T_SAT from its first entry: the ticket, the stream's sprites, the rockets (T_NSPR: the entries)
.global te_spr
te_spr:
  stz vdc_ar
  st0 #0
  lda T_SAT
  sta $0002
  lda T_SAT+1
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  stz T_NSPR
  ; the ticket (from frame 61: sliding in to 76, x TTKX), 7 sprites of 32 × 32
  lda T_T+1
  bne 1f
  lda T_T
  cmp #61
  bcc 4f
  cmp #77
  bcs 1f
  sbc #60               ; (carry clear: t − 61)
  asl a
  tax
  lda TTKX,x
  sta s_x
  lda TTKX+1,x
  sta s_x+1
  bra 2f
1:
  lda #62
  sta s_x
  stz s_x+1
2:
  lda s_x
  clc
  adc #32
  sta s_x
  bcc 1f
  inc s_x+1
1:
  lda #<(194 + 64)
  sta s_y
  lda #>(194 + 64)
  sta s_y+1
  lda #<(TE_TKC * 2)
  sta s_p
  lda #>(TE_TKC * 2)
  sta s_p+1
  lda #<(0x1180 | TE_TKPAL)
  sta s_at
  lda #>(0x1180 | TE_TKPAL)
  sta s_at+1
  lda #7
  sta s_k
3:
  jsr spr
  lda s_x
  clc
  adc #32
  sta s_x
  bcc 1f
  inc s_x+1
1:
  lda s_p
  clc
  adc #8
  sta s_p
  bcc 1f
  inc s_p+1
1:
  dec s_k
  bne 3b
4:
  ; the stream's sprites: its looks' parts (n, n × (dx, dy, pattern word, palette)), the riders bobbing
  lda T_GI
  lsr a
  lsr a
  lsr a
  lsr a
  sta s_g0
  lda T_GI
  and #15
  clc
  adc s_g0
  sta s_g1
  stz s_j
  stz w_i
5:
  lda w_i
  cmp T_NS
  bcc 1f
  jmp 8f
1:
  asl a
  asl a
  tax
  lda T_PREV,x
  sta w_a
  lda T_PREV+1,x
  sta w_a+1
  lda T_PREV+2,x
  sta w_v
  stz w_v+1
  ; a rider: + its bob
  lda w_i
  cmp s_g0
  bcc 1f
  cmp s_g1
  bcs 1f
  jsr bob
1:
  ; the look's parts (bob's ge uses w_r: the look read after it)
  lda w_i
  asl a
  asl a
  tax
  lda T_PREV+3,x
  asl a
  tax
  lda lvl,x
  clc
  adc #<lvl
  sta P
  lda lvl+1,x
  adc #>lvl
  sta P+1
  getbm
  sta w_n
  bne .Lj198
  jmp 7f
.Lj198:
6:
  getbm
  clc
  adc w_a
  sta s_x
  lda w_a+1
  adc #0
  sta s_x+1
  lda s_x
  clc
  adc #32
  sta s_x
  bcc 1f
  inc s_x+1
1:
  getbm
  clc
  adc w_v
  sta s_y
  lda w_v+1
  adc #0
  sta s_y+1
  lda s_y
  clc
  adc #64
  sta s_y
  bcc 1f
  inc s_y+1
1:
  getbm
  sta s_p
  getbm
  sta s_p+1
  getbm
  ora #$80
  sta s_at
  stz s_at+1
  jsr spr
  dec w_n
  beq .Lj238
  jmp 6b
.Lj238:
7:
  inc w_i
  jmp 5b
8:
  ; the rockets (behind the background)
  stz w_i
1:
  ldx w_i
  txa
  asl a
  tay
  lda BTW,y
  sta P
  lda BTW+1,y
  sta P+1
  lda (P)
  cmp #2
  bne 2f
  ldy #BT_Y
  lda (P),y
  clc
  adc #64
  sta s_y
  lda #0
  adc #0
  sta s_y+1
  ldy #BT_X
  lda (P),y
  clc
  adc #32
  sta s_x
  iny
  lda (P),y
  adc #0
  sta s_x+1
  lda #<(TE_RKC * 2)
  sta s_p
  lda #>(TE_RKC * 2)
  sta s_p+1
  lda #TE_RKPAL
  sta s_at
  stz s_at+1
  jsr spr
2:
  inc w_i
  lda w_i
  cmp #5
  bne 1b
  rts

; the rider's bob (game.js ghostAt: round(2 sin(t / 9 + 1.7 i))) into w_v: its phase a = T_BOB's top + TBOBO[s_j]
bob:
  lda s_j
  asl a
  tax
  inc s_j
  lda T_BOB+2
  clc
  adc TBOBO,x
  sta w_k
  lda T_BOB+3
  adc TBOBO+1,x
  sta w_k+1
  bmi 5f
  ; a < 0x8000: 2 for T75 ≤ a ≤ 0x8000 − T75, 1 for T25 ≤ a ≤ 0x8000 − T25
  ldx #2
  lda #<TE_T75
  ldy #>TE_T75
  jsr ge
  bcc 1f
  lda #<(0x8000 - TE_T75 + 1)
  ldy #>(0x8000 - TE_T75 + 1)
  jsr ge
  bcc 3f
1:
  ldx #1
  lda #<TE_T25
  ldy #>TE_T25
  jsr ge
  bcc 9f
  lda #<(0x8000 - TE_T25 + 1)
  ldy #>(0x8000 - TE_T25 + 1)
  jsr ge
  bcs 9f
  bra 3f
5:
  ; a ≥ 0x8000: −2 for 0x8000 + T75 < a < 0x10000 − T75, −1 for 0x8000 + T25 < a < 0x10000 − T25
  ldx #$FE
  lda #<(0x8000 + TE_T75 + 1)
  ldy #>(0x8000 + TE_T75 + 1)
  jsr ge
  bcc 1f
  lda #<(0x10000 - TE_T75)
  ldy #>(0x10000 - TE_T75)
  jsr ge
  bcc 3f
1:
  ldx #$FF
  lda #<(0x8000 + TE_T25 + 1)
  ldy #>(0x8000 + TE_T25 + 1)
  jsr ge
  bcc 9f
  lda #<(0x10000 - TE_T25)
  ldy #>(0x10000 - TE_T25)
  jsr ge
  bcs 9f
3:
  ; w_v += X (signed)
  txa
  clc
  adc w_v
  sta w_v
  txa
  bmi 4f
  lda #0
  bra 6f
4:
  lda #$FF
6:
  adc w_v+1
  sta w_v+1
9:
  rts
; carry: w_k ≥ (A | Y << 8)
ge:
  sta w_c
  lda w_k+1
  sty w_r
  cmp w_r
  bne 1f
  lda w_k
  cmp w_c
1:
  rts

; the rest of the table empty
.global te_fill
te_fill:
  ; (only the entries this table had last time past those now: the rest are clear)
  ldx #0
  lda T_SAT+1
  cmp #>0x7E00
  beq 0f
  inx
0:
  lda T_OLDS,x
  tay
  lda T_NSPR
  sta T_OLDS,x
1:
  cpy T_NSPR
  beq 9f
  bcc 9f
  inc T_NSPR
  ldx #8
2:
  st1 #0
  st2 #0
  dex
  bne 2b
  bra 1b
9:
  rts

