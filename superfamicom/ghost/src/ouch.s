; GHOST TRAIN (SFC) — the miss's close-up (こあ 2026-12-17: Stella comes at the screen, growing; then 「トロッコごと」):
; from OU_T0 frames into a miss (not a fall) the cart with her ouch pose on it (tools/ouch.js: 16 frames, turning and
; growing to 2.4×, upright at the last) flies from where it was to the screen's middle (OU_ZT frames, easing out), hangs
; there, then drops away below.
; The frames take Stella's, the cart's and the arm's tiles (0-95: up to 24 pieces) and palettes 0-2 (hers, the cart's); the cart and
; the arm are not drawn meanwhile, and their frames are sent again afterwards (f_stella / f_cart / f_arm $FFFF).
; Code in bank $81 (CODE1).

OU_T0 = 8                    ; (the first frames: the miss as before, the ouch pose thrown up with the cart)
OU_ZT = 48                   ; frames to come at the screen (3 a picture)
OU_HT = 24                   ; then held
OU_CX = 128                  ; where it ends: its middle
OU_CY = 112

ou_x0 = $7FDE40              ; the picture's middle on screen when it began (bank $7F's spare block, after debug.s's)
ou_y0 = $7FDE42
ou_f = $7FDE44               ; the picture in VRAM

.segment "CODE1"

; OuchDraw (DrawCart, in a miss but a fall): carry set when it drew the picture (the cart's own drawing skipped)
OuchDraw:
  AI16
  lda mt
  sec
  sbc #OU_T0
  bpl @go
  lda bo_on                  ; (the boss's cells in the close-up's tiles move out meanwhile)
  beq :+
  jsl BossOuchP
: clc
  rtl
@go:
: sta t4                     ; t
  bne :+
  lda c_sx                   ; (the picture's middle: the cart 32 × 14 above its origin and her pose over it, 32 × 28 in all)
  sta f:ou_x0
  lda c_sy
  sec
  sbc #14
  sta f:ou_y0
  lda #$FFFF
  sta f:ou_f
  lda bo_on                  ; (a boss on: the spare pieces of those tiles it had, back — こあ 2026-12-18 MR. MIDNIGHT)
  beq :+
  jsl BossOuchL
: lda #$FFFF                 ; (the cart's and Stella's tiles are taken)
  sta f_stella
  sta f_cart
  sta f_arm
  ; the picture: t / 3, the last from OU_ZT on
  lda t4
  cmp #OU_ZT
  bcc :+
  lda #OU_ZT-1
: sta WRDIVL
  A8
  lda #3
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
  sta t5
  cmp f:ou_f
  beq :+
  sta f:ou_f
  ldx #.loword(SPR_OUCH)
  ldy #^SPR_OUCH
  sty t7
  jsl FramePtr
  lda #0
  jsl FrameUpload
: ; where: eased from (x0, y0) to the middle; then held; then falling (+ (t − held)² / 4)
  lda t4
  cmp #OU_ZT
  bcc :+
  lda #OU_ZT-1
: tax
  lda f:OU_EASE,x
  and #$FF
  sta t6                     ; 0 … 255
  lda #OU_CX
  sec
  sbc f:ou_x0
  jsr OuMix
  clc
  adc f:ou_x0
  sta spr_x
  lda #OU_CY
  sec
  sbc f:ou_y0
  jsr OuMix
  clc
  adc f:ou_y0
  sta spr_y
  lda t4
  sec
  sbc #OU_ZT+OU_HT
  bmi @draw
  cmp #40
  bcc :+
  sec                        ; (gone below)
  rtl
: A8
  sta WRMPYA
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  lsr
  lsr
  clc
  adc spr_y
  sta spr_y
@draw:
  lda t5
  ldx #.loword(SPR_OUCH)
  ldy #^SPR_OUCH
  sty t7
  jsl FramePtr
  stz spr_tile
  lda #$3000                 ; priority 3, palette 0 (the pieces: +0 / +1 hers, +2 the cart's)
  sta spr_attr
  jsl DrawFrame
  sec
  rtl

; OuMix: A = a signed distance → A × t6 / 256 (signed)
OuMix:
  .a16
  php
  bpl :+
  eor #$FFFF
  inc a
: A8
  sta WRMPYA
  lda t6
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  xba
  and #$FF
  plp
  bpl :+
  eor #$FFFF
  inc a
: rts
; 1 − (1 − u)² over OU_ZT frames, × 255
OU_EASE:
  .repeat OU_ZT, i
  .byte 255 - (255 * (OU_ZT - 1 - i) * (OU_ZT - 1 - i)) / ((OU_ZT - 1) * (OU_ZT - 1))
  .endrep
