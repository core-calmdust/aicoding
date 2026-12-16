; GHOST TRAIN (PC Engine): 16 × 16 → 32 multiplies (shift and add, ~600 cycles; the library's __mulsi3 is 32 × 32).
;   u32 mulu16(u16 a, u16 b)   s32 muls16(s16 a, s16 b)
; llvm-mos: a in A (low) X (high), b in __rc2 __rc3; the result in A X __rc2 __rc3 (low to high).
.section .zp.bss,"aw",@nobits
m_t: .zero 2          ; the multiplicand
m_p: .zero 2          ; the multiplier, shifted out
m_h: .zero 2          ; the product's high half
m_l: .zero 2          ; its low half
m_s: .byte 0          ; the sign (bit 7)
.text
.global mulu16
mulu16:
  sta m_t
  stx m_t+1
  lda __rc2
  sta m_p
  lda __rc3
  sta m_p+1
mul_core:
  ; the multiplier (m_p) is the operand with the smaller high byte; when that is 0, 8 steps do
  lda m_p+1
  cmp m_t+1
  bcc 0f
  ldx m_t
  ldy m_t+1
  lda m_p
  sta m_t
  lda m_p+1
  sta m_t+1
  stx m_p
  sty m_p+1
0:
  stz m_h
  stz m_h+1
  lda m_p+1
  beq .Lm8
  ldx #16
1:
  lsr m_p+1
  ror m_p
  bcc 2f
  clc
  lda m_h
  adc m_t
  sta m_h
  lda m_h+1
  adc m_t+1
  sta m_h+1
2:
  ror m_h+1
  ror m_h
  ror m_l+1
  ror m_l
  dex
  bne 1b
  lda m_h
  sta __rc2
  lda m_h+1
  sta __rc3
  lda m_l
  ldx m_l+1
  rts
.Lm8:
  ; an 8-bit multiplier: the product is m_h:m_l+1 (24 bits)
  ldx #8
1:
  lsr m_p
  bcc 2f
  clc
  lda m_h
  adc m_t
  sta m_h
  lda m_h+1
  adc m_t+1
  sta m_h+1
2:
  ror m_h+1
  ror m_h
  ror m_l+1
  dex
  bne 1b
  lda m_h+1
  sta __rc2
  stz __rc3
  lda m_l+1
  ldx m_h
  rts

.global muls16
muls16:
  sta m_t
  stx m_t+1
  txa
  eor __rc3
  sta m_s
  ; |a|
  bit m_t+1
  bpl 1f
  sec
  lda #0
  sbc m_t
  sta m_t
  lda #0
  sbc m_t+1
  sta m_t+1
1:
  ; |b|
  lda __rc2
  sta m_p
  lda __rc3
  sta m_p+1
  bpl 2f
  sec
  lda #0
  sbc m_p
  sta m_p
  lda #0
  sbc m_p+1
  sta m_p+1
2:
  jsr mul_core
  bit m_s
  bpl 3f
  ; negate the 32-bit result (A X rc2 rc3)
  eor #$FF
  clc
  adc #1
  pha
  txa
  eor #$FF
  adc #0
  tax
  lda __rc2
  eor #$FF
  adc #0
  sta __rc2
  lda __rc3
  eor #$FF
  adc #0
  sta __rc3
  pla
3:
  rts

; u16 mulu8(u8 a, u8 b): a in A, b in X; the product in A (low) X (high)
.global mulu8
mulu8:
  stx m_p
  sta m_t
  cla
  ldx #8
1:
  lsr m_p
  bcc 2f
  clc
  adc m_t
2:
  ror a
  ror m_l
  dex
  bne 1b
  tax
  lda m_l
  rts
