; PETTANTAN! (Famicom) — metasprites into the OAM buffer
.segment "ZEROPAGE"
ms_x:    .res 1      ; top-left of the sprite picture (px, wraps)
ms_y:    .res 2      ; top-left y, signed 16 (off the top / bottom is clipped per tile)
ms_flip: .res 1      ; $40 = mirrored, $80 = upside down (single-row pictures only)
ms_pal:  .res 1      ; $FF = the tiles' own palettes, else palette 0-3 for every tile
ms_pri:  .res 1      ; ORed into the attributes ($20 = behind the background)
ms_w:    .res 1

.segment "FIXED"
; draw_meta: ptr = metasprite (width, then dx dy tile attr ... $80)
draw_meta:
  ldy #0
  lda (ptr),y
  sta ms_w
  iny
@cell:
  lda (ptr),y
  cmp #$80
  beq @done
  ldx oam_i
  ; x
  sta t2                ; dx
  lda ms_flip
  and #$40
  beq @nf
  lda ms_w
  sec
  sbc t2
  sec
  sbc #8
  sta t2
@nf:
  lda ms_x
  clc
  adc t2
  sta oam+3,x
  ; y = ms_y + dy, clipped
  iny
  lda (ptr),y
  clc
  adc ms_y
  sta t2
  lda ms_y+1
  adc #0
  bne @skip3            ; above the top or below 256
  lda t2
  cmp #239
  bcs @skip3
  sec
  sbc #1                ; OAM y is one line early
  sta oam+0,x
  iny
  lda (ptr),y
  sta oam+1,x
  iny
  lda (ptr),y
  eor ms_flip
  ldx ms_pal
  bmi @own
  and #%11111100
  ora ms_pal
@own:
  ora ms_pri
  ldx oam_i
  sta oam+2,x
  iny
  txa
  clc
  adc #4
  sta oam_i
  beq @done             ; OAM full
  jmp @cell
@skip3:
  iny
  iny
  iny
  jmp @cell
@done:
  rts
