; GHOST TRAIN (SFC) — arithmetic on the CPU's multiplier (8×8 unsigned, $4202/$4203 → $4216, 8 cycles)

.segment "ZEROPAGE"
m_a: .res 2
m_b: .res 2
m_r: .res 4               ; product (32 bit)
m_s: .res 2
.segment "CODE"

; MulS16: A × X, both signed 16 bit → m_r (32 bit); returns A = bits 8-23 (8.8 × 8.8 → 8.8). Keeps Y.
MulS16:
  .a16
  .i16
  stz m_s
  cmp #$8000
  bcc :+
  eor #$FFFF
  inc a
  inc m_s
: sta m_a
  txa
  cmp #$8000
  bcc :+
  eor #$FFFF
  inc a
  inc m_s
: sta m_b
  jsr MulU16
  lda m_s
  lsr
  bcc @pos
  lda m_r
  eor #$FFFF
  clc
  adc #1
  sta m_r
  lda m_r+2
  eor #$FFFF
  adc #0
  sta m_r+2
@pos:
  lda m_r+1
  rts

; MulU16: m_a × m_b (unsigned 16) → m_r
MulU16:
  .a16
  .i16
  A8
  lda m_a
  sta WRMPYA
  lda m_b
  sta WRMPYB                 ; al × bl
  nop
  nop
  nop
  A16
  lda RDMPYL
  sta m_r
  stz m_r+2
  A8
  lda m_b+1
  sta WRMPYB                 ; al × bh
  nop
  nop
  nop
  A16
  lda RDMPYL
  clc
  adc m_r+1
  sta m_r+1
  A8
  lda #0
  adc #0
  sta m_r+3
  lda m_a+1
  sta WRMPYA
  lda m_b
  sta WRMPYB                 ; ah × bl
  nop
  nop
  nop
  A16
  lda RDMPYL
  clc
  adc m_r+1
  sta m_r+1
  A8
  lda m_r+3
  adc #0
  sta m_r+3
  lda m_b+1
  sta WRMPYB                 ; ah × bh
  nop
  nop
  nop
  A16
  lda RDMPYL
  clc
  adc m_r+2
  sta m_r+2
  rts

; MulU8: A × X (both 0-255) → A
MulU8:
  .a16
  .i16
  A8
  sta WRMPYA
  txa
  sta WRMPYB
  nop
  nop
  nop
  nop
  A16
  lda RDMPYL
  rtl

; Div16: A / X (unsigned, X ≤ 255) → A quotient, X remainder (the CPU's divider, 16 cycles)
DivU8:
  .a16
  .i16
  sta WRDIVL
  txa
  A8
  sta WRDIVB
  A16
  nop
  nop
  nop
  nop
  nop
  nop
  nop
  nop
  lda RDDIVL
  ldx RDMPYL
  rts

; Rand: a new random word (xorshift16), as the browser's rng() only in spirit (Math.random)
Rand16:
  .a16
  lda rng
  asl
  asl
  asl
  asl
  asl
  asl
  asl
  eor rng
  sta rng
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  eor rng
  sta rng
  asl
  asl
  asl
  asl
  asl
  asl
  asl
  asl
  eor rng
  sta rng
  rts

