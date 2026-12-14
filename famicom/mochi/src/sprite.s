; PETTANTAN! (Famicom) — metasprites into the OAM buffer
.segment "ZEROPAGE"
ms_x:    .res 1      ; top-left of the sprite picture (px, wraps)
ms_y:    .res 2      ; top-left y, signed 16 (off the top / bottom is clipped per tile)
ms_flip: .res 1      ; $40 = mirrored, $80 = upside down (single-row pictures only)
ms_pal:  .res 1      ; $FF = the tiles' own palettes, else palette 0-3 for every tile
ms_pri:  .res 1      ; ORed into the attributes ($20 = behind the background)
ms_w:    .res 1
ms_and:  .res 1      ; draw_meta's per-picture attribute mask / bits, y - 1, width - 8
ms_or:   .res 1
ms_ym:   .res 2
ms_wf:   .res 1
ms_hy:   .res 1      ; sprites with OAM y below this go behind the background (23 on the play screen, else 0)

.segment "FIXED"
; draw_meta: ptr = metasprite (width, then dx dy tile attr ... $80)
; (tightened 2026-12-11 for the crowded stage 3: the palette / priority / flip / y-1 work is done once per picture
; and the OAM index stays in X — about a third fewer cycles per tile. こあ「敵がたくさんいる時にフレームレートが落ちる」)
draw_meta:
  ; the commonest picture first (own attributes, in front, wholly on screen below the HUD band, not upside down):
  ; straight into its loop, without the general set-up (こあ2 2026-12-14「2-4とかでちょっと処理落ち」)
  lda ms_pal
  bpl @gen
  lda ms_pri
  bne @gen
  lda ms_y+1
  bne @gen
  ldy ms_y
  dey                     ; OAM y is one line early
  cpy #198
  bcs @gen
  cpy ms_hy
  bcc @gen
  sty ms_ym
  ldx oam_i
  lda ms_flip
  bne :+
  ldy #1
  jmp @fa0
: cmp #$40
  bne @gen
  ldy #0
  lda (ptr),y
  sec
  sbc #8
  clc
  adc ms_x
  sta ms_wf               ; (width - 8 + x: the mirrored loop's x is this - dx)
  iny
  jmp @fl0t
@gen:
  lda ms_pal
  bmi @own
  lda #$FC
  sta ms_and
  lda ms_pal
  ora ms_pri
  sta ms_or
  jmp @set
@own:
  lda #$FF
  sta ms_and
  lda ms_pri
  sta ms_or
@set:
  sec                     ; OAM y is one line early: y - 1 once
  lda ms_y
  sbc #1
  sta ms_ym
  lda ms_y+1
  sbc #0
  sta ms_ym+1
  ldy #0
  lda (ptr),y
  sec
  sbc #8
  sta ms_wf               ; mirrored: x = width - 8 - dx
  iny
  ldx oam_i
  ; wholly on screen (every picture's dy is under 40): the per-tile y clip is not needed
  lda ms_ym+1
  bne @cell
  lda ms_ym
  cmp #198
  bcs @cell
  ; not mirrored and wholly below the HUD band (y - 1 >= ms_hy; dy is never negative): no flip and no HUD test per
  ; tile either — about a fifth fewer cycles a tile (こあ2 2026-12-14「2-4とかでちょっと処理落ち」)
  cmp ms_hy
  bcs @below
  jmp @fast
@below:
  lda ms_or                 ; own attributes as they are (ms_or 0, ms_and $FF): most pictures
  bne @attr
  lda ms_and
  cmp #$FF
  bne @attr
  lda ms_flip
  bne :+
  jmp @fa0
: cmp #$40
  bne :+
  jmp @fl0
: jmp @fast
@attr:
  lda ms_flip
  bne :+
  jmp @fa
: cmp #$40
  bne :+
  jmp @fl
: jmp @fast
@cell:
  lda (ptr),y             ; dx
  cmp #$80
  beq @done
  bit ms_flip
  bvc @nf
  eor #$FF
  sec
  adc ms_wf
@nf:
  clc
  adc ms_x
  sta oam+3,x
  iny
  lda (ptr),y             ; y = ms_y + dy, clipped
  clc
  adc ms_ym
  sta t2
  lda ms_ym+1
  adc #0
  bne @skip3              ; above the top or below 256
  lda t2
  cmp #238
  bcs @skip3
  sta oam+0,x
  cmp ms_hy               ; over the HUD (play screen only): behind the background, the HUD letters in front
  iny
  lda (ptr),y
  sta oam+1,x
  iny
  lda (ptr),y
  eor ms_flip
  and ms_and
  ora ms_or
  bcs :+
  ora #$20
: sta oam+2,x
  iny
  inx
  inx
  inx
  inx
  bne @cell               ; (0: the OAM is full)
@done:
  stx oam_i
  rts
@skip3:
  iny
  iny
  iny
  jmp @cell
@fast:
  lda (ptr),y             ; dx
  cmp #$80
  beq @done
  bit ms_flip
  bvc @ff
  eor #$FF
  sec
  adc ms_wf
@ff:
  clc
  adc ms_x
  sta oam+3,x
  iny
  lda (ptr),y
  clc
  adc ms_ym
  sta oam+0,x
  cmp ms_hy
  iny
  lda (ptr),y
  sta oam+1,x
  iny
  lda (ptr),y
  eor ms_flip
  and ms_and
  ora ms_or
  bcs :+
  ora #$20
: sta oam+2,x
  iny
  inx
  inx
  inx
  inx
  bne @fast
  stx oam_i
  rts
@fa:
  lda (ptr),y             ; dx
  cmp #$80
  beq @fdone
  clc
  adc ms_x
  sta oam+3,x
  iny
  lda (ptr),y
  clc
  adc ms_ym
  sta oam+0,x
  iny
  lda (ptr),y
  sta oam+1,x
  iny
  lda (ptr),y
  and ms_and
  ora ms_or
  sta oam+2,x
  iny
  inx
  inx
  inx
  inx
  bne @fa
@fdone:
  stx oam_i
  rts
@fa0:                     ; (not mirrored, own attributes)
  lda (ptr),y             ; dx
  cmp #$80
  beq @f0done
  clc
  adc ms_x
  sta oam+3,x
  iny
  lda (ptr),y
  clc
  adc ms_ym
  sta oam+0,x
  iny
  lda (ptr),y
  sta oam+1,x
  iny
  lda (ptr),y
  sta oam+2,x
  iny
  inx
  inx
  inx
  inx
  bne @fa0
@f0done:
  stx oam_i
  rts
@fl0:                     ; (mirrored, own attributes)
  lda ms_wf
  clc
  adc ms_x
  sta ms_wf
@fl0t:
  lda (ptr),y             ; dx
  cmp #$80
  beq @f0done
  eor #$FF
  sec
  adc ms_wf
  sta oam+3,x
  iny
  lda (ptr),y
  clc
  adc ms_ym
  sta oam+0,x
  iny
  lda (ptr),y
  sta oam+1,x
  iny
  lda (ptr),y
  eor #$40
  sta oam+2,x
  iny
  inx
  inx
  inx
  inx
  bne @fl0t
  stx oam_i
  rts
@fl:                      ; the same, mirrored: x = (width - 8 + ms_x) - dx
  lda ms_wf
  clc
  adc ms_x
  sta ms_wf
@flt:
  lda (ptr),y             ; dx
  cmp #$80
  beq @fdone
  eor #$FF
  sec
  adc ms_wf
  sta oam+3,x
  iny
  lda (ptr),y
  clc
  adc ms_ym
  sta oam+0,x
  iny
  lda (ptr),y
  sta oam+1,x
  iny
  lda (ptr),y
  eor #$40
  and ms_and
  ora ms_or
  sta oam+2,x
  iny
  inx
  inx
  inx
  inx
  bne @flt
  stx oam_i
  rts

; draw_mallets: the kine's height for each step of a mortar's 96-frame cycle (was mul8 each frame; its strike
; 26 - (c - 70) * 6.5 had come out as 26 26 25 25 and then a jump to 0: now 26 19 13 6 as the arcade's)
mal_htab:
  .byte 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 10, 10, 11, 11, 12
  .byte 12, 13, 13, 14, 15, 15, 16, 16, 17, 17, 18, 18, 19, 19, 20, 21
  .byte 21, 22, 22, 23, 23, 24, 24, 25, 26, 26, 26, 26, 26, 26, 26, 26
  .byte 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26
  .byte 26, 26, 26, 26, 26, 26, 26, 19, 13, 6, 0, 0, 0, 0, 0, 0
  .byte 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3

; item_step: n / 3 for n = 0..80 (the dango total, doubled for the second fruit)
div3_tab:
  .byte 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5
  .byte 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10
  .byte 10, 11, 11, 11, 12, 12, 12, 13, 13, 13, 14, 14, 14, 15, 15, 15
  .byte 16, 16, 16, 17, 17, 17, 18, 18, 18, 19, 19, 19, 20, 20, 20, 21
  .byte 21, 21, 22, 22, 22, 23, 23, 23, 24, 24, 24, 25, 25, 25, 26, 26
  .byte 26
