; PETTANTAN! (Famicom) — multiply / divide. All keep X.
.segment "ZEROPAGE"
m_a:  .res 2
m_b:  .res 2
m_p:  .res 4
m_q:  .res 2
m_t:  .res 1

.segment "FIXED"
; mul8: A * Y → m_p (16 bit)
mul8:                     ; (the loop unrolled: no counter, ~40 cycles fewer; leaves Y = 0 as the loop did)
  sta m_t
  sty m_p
  lda #0
  lsr m_p
.repeat 8
  bcc :+
  clc
  adc m_t
: ror
  ror m_p
.endrepeat
  sta m_p+1
  ldy #0
  rts

; umul16: m_a * m_b → m_p (32 bit)
umul16:
  lda #0
  sta m_p+2
  sta m_p+3
  ldy #16
@l:
  lsr m_b+1
  ror m_b
  bcc :+
  clc
  lda m_p+2
  adc m_a
  sta m_p+2
  lda m_p+3
  adc m_a+1
  sta m_p+3
: ror m_p+3
  ror m_p+2
  ror m_p+1
  ror m_p
  dey
  bne @l
  rts

; mulq: m_a (16) * A (8) >> 8 → m_q (16)
mulq:
  sta m_t
  ldy m_a
  jsr mul8             ; lo * k
  lda m_p+1
  sta m_q              ; (lo * k) >> 8
  lda m_t
  ldy m_a+1
  jsr mul8             ; hi * k
  clc
  lda m_p
  adc m_q
  sta m_q
  lda m_p+1
  adc #0
  sta m_q+1
  rts

; div16_8: m_a = m_a / A (A > 0)
div16_8:
  sta m_t
  lda #0
  ldy #16
@l:
  asl m_a
  rol m_a+1
  rol
  bcs @sub
  cmp m_t
  bcc @n
@sub:
  sbc m_t
  inc m_a
@n:
  dey
  bne @l
  rts
