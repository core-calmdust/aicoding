; GHOST TRAIN (SFC) — the set pieces' bulbs (browser scenery.js: the ferris wheel's, the carousel's, the pier's... lamps
; blinking by the frame; claude/sfc-ghost-spec.md §22). tools/pack.js finds the bulbs' core pixels in the captured frames
; (tools/extract-scenery.js) and gives each blink pattern a colour of its own in the long mid's palettes (BG 3-6); here
; each frame the colours whose pattern changed are written again (CgPush), on or off.
;   LAMPS: per stage a long pointer (0: none) to n, then per class: on, off (BGR555), the pattern (32 bytes: bit f & 7
;   of byte f >> 3 on frame f & 255), the count of CGRAM entries, the entries.
; Code in bank $81 (CODE1). The state in bank $7F's spare block after tut.s's.

LMP = $7FE7C0
lm_p = LMP                   ; the stage's lamps (long; bank 0: none)
lm_st = LMP+4                ; per class its last state (0 off, 1 on, $FF unknown), 8 bytes
LM_MAX = 8
CG_MAX = 8                   ; (sys.s cg_start: the queue's size)

.segment "CODE1"

; LampsInit: on a stage's load (its palettes are in CGRAM again: the off colours)
LampsInit:
  AI16
  lda stage
  sta t0
  asl
  adc t0
  tax
  lda f:LAMPS,x
  sta f:lm_p
  lda f:LAMPS+2,x
  and #$00FF
  sta f:lm_p+2
  lda #$FFFF
  sta f:lm_st
  sta f:lm_st+2
  sta f:lm_st+4
  sta f:lm_st+6
  rtl

; LampsStep: a game frame (not under the tally's palettes, nor the CONTINUE? scene)
LampsStep:
  AI16
  lda f:lm_p+2
  bne :+
  rtl
: sta p0+2
  lda f:lm_p
  sta p0
  sta t3                     ; t3: the class's address (low)
  lda frame
  and #7
  tax
  lda f:LmBit,x
  and #$00FF
  sta t4                     ; t4: the bit
  lda frame
  and #$00F8
  lsr
  lsr
  lsr
  sta t5                     ; t5: the byte
  lda [p0]
  and #$00FF
  sta t1                     ; t1: classes left
  inc t3
  stz t2                     ; t2: the class
@cl:
  ; the pattern's bit
  lda t3
  clc
  adc #4
  adc t5
  sta p0
  lda [p0]
  and t4
  beq :+
  lda #1
: sta t6
  ldx t2
  lda f:lm_st,x
  and #$00FF
  cmp t6
  beq @nx
  ; changed: room in the queue for all its entries?
  lda t3
  clc
  adc #36
  sta p0
  lda [p0]
  and #$00FF
  sta t0                     ; t0: entries
  clc
  adc cg_n
  cmp #CG_MAX+1
  bcs @nx                    ; (no: next frame)
  lda p0+2
  sta t7
@en: inc p0
  lda [p0]
  and #$00FF
  pha
  lda t6                     ; the colour: on (+0) or off (+2)
  eor #1
  asl
  clc
  adc t3
  tax
  ldy #2
  pla
  jsl CgPush
  dec t0
  bne @en
  A8
  lda t6
  ldx t2
  sta f:lm_st,x
  A16
@nx:
  ; the next class: 4 + 32 + 1 + entries
  lda t3
  clc
  adc #36
  sta p0
  lda [p0]
  and #$00FF
  clc
  adc t3
  adc #37
  sta t3
  inc t2
  dec t1
  beq :+
  jmp @cl
:
  rtl

LmBit: .byte 1, 2, 4, 8, 16, 32, 64, 128
