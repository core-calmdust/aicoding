; GHOST TRAIN (SFC) — sprites: the OAM shadow, metasprite frames (tools/sprpack.js), their tile uploads
; OBJ tiles at VR_OBJ, 8×8 / 16×16 (OBSEL). An actor owns a "double row" of 32 tiles (8 pieces of 16×16); a frame is
; DMA'd into it when it changes.

.segment "BSS"
oam_prev: .res 2          ; sprites used last frame (the rest are hidden)
spr_x: .res 2             ; DrawFrame: the actor's screen position
spr_y: .res 2
spr_tile: .res 2          ; first tile of its double row
spr_attr: .res 2          ; OAM attribute byte (priority, palette base, no flips) in the high byte
.segment "CODE"

OBJ_TOP = 16              ; world line 0 on screen (sprites are in screen rows; the BGs' VOFS are one less)

; start a frame's sprite list
OamBegin:
  AI16
  stz oam_n
  ldx #0
@h: stz oam+512,x
  inx
  inx
  cpx #32
  bne @h
  rtl

; hide what was used last frame and not now
OamEnd:
  AI16
  lda oam_n
  cmp oam_prev
  bcs @d
  asl
  asl
  tax
  lda oam_prev
  asl
  asl
  sta t0
  A8
  lda #240
@l: sta oam+1,x
  inx
  inx
  inx
  inx
  cpx t0
  bcc @l
  A16
@d: lda oam_n
  sta oam_prev
  rtl

; SprPut: t0 = x, t1 = y (screen, signed), t2 = tile (low 9 bits) | attr << 8 (vhoppcc: c bit 0 = tile bit 8),
; t3 = 1 for 16×16. Off-screen sprites are skipped. Keeps X.
SprPut:
  .a16
  .i16
  lda oam_n
  cmp #128
  bcs @no
  lda t0
  clc
  adc #16
  cmp #256+16
  bcs @no
  lda t1
  clc
  adc #16
  cmp #224+16
  bcs @no
  phx
  lda oam_n
  asl
  asl
  tax
  A8
  lda t0
  sta oam,x
  lda t1
  sta oam+1,x
  A16
  lda t2
  sta oam+2,x
  ; the high table: bit 0 = x bit 8, bit 1 = size, two bits a sprite
  lda oam_n
  and #3
  asl
  tax                        ; shift
  lda t3
  asl
  sta t4
  lda t0
  xba
  and #1
  ora t4
  cpx #0
  beq @s
@sh: asl
  dex
  bne @sh
@s: sta t4
  lda oam_n
  lsr
  lsr
  tax
  A8
  lda oam+512,x
  ora t4
  sta oam+512,x
  A16
  inc oam_n
  plx
@no:
  rts

; DrawFrame: p0 = the frame (long), spr_x / spr_y = the actor's origin on screen, spr_tile, spr_attr. Puts its pieces
; (16×16) in order: piece k uses tile spr_tile + 2k (+32 after the 8th), palette spr_attr + its palette bit.
DrawFrame:
  AI16
  lda [p0]
  and #$FF
  beq @d
  sta t5                     ; pieces left
  stz t6                     ; piece number
  ldy #1
@p:
  lda [p0],y                 ; dx (signed byte)
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc spr_x
  sta t0
  iny
  lda [p0],y
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc spr_y
  sta t1
  iny
  lda [p0],y                 ; palette 0/1
  and #$FF
  asl                        ; → attr bits 1-3 (palette) in the high byte
  xba
  clc
  adc spr_attr
  sta t2
  iny
  lda t6
  cmp #8
  bcc :+
  adc #8-1                   ; (carry set) pieces 8-15: the second double row (+32 tiles)
: asl
  clc
  adc spr_tile
  and #$1FF
  ora t2
  sta t2
  lda #1
  sta t3
  phy
  jsr SprPut
  ply
  inc t6
  dec t5
  bne @p
@d:
  rtl

; FrameUpload: p0 = the frame, A = the first tile of the actor's double row. Queues its tile data.
FrameUpload:
  AI16
  sta t0
  lda [p0]
  and #$FF
  beq @d
  sta t1                     ; pieces
  asl
  adc t1
  inc a
  clc
  adc p0
  sta t2                     ; source: after the header
  lda p0+2
  sta t7
  lda #$80
  sta t6
@row:
  lda t1
  cmp #8
  bcc :+
  lda #8
: sta t3                     ; pieces in this row
  xba
  lsr
  lsr                        ; ×64 bytes
  sta t4
  ; top halves → tile t0, bottom halves → t0 + 16
  lda t0
  jsr ObjVA
  ldx t2
  ldy t4
  jsl VqPush
  lda t2
  clc
  adc t4
  sta t2
  lda t0
  clc
  adc #16
  jsr ObjVA
  ldx t2
  ldy t4
  jsl VqPush
  lda t2
  clc
  adc t4
  sta t2
  lda t0
  clc
  adc #32
  sta t0
  lda t1
  sec
  sbc t3
  sta t1
  bne @row
@d:
  rtl

; p0 = frame A of the pointer table at (t7:X)  — FramePtr: X = table low, t7 = its bank, A = frame number
FramePtr:
  AI16
  sta t0
  asl
  adc t0
  sta t0
  txa
  clc
  adc t0
  sta p1
  lda t7
  sta p1+2
  lda [p1]
  sta p0
  ldy #1
  lda [p1],y
  sta p0+1
  rtl

; ObjVA: A = an OBJ tile → its VRAM word address. Tiles 0-255 are at VR_OBJ, 256-511 at VR_OBJ2 (OBSEL's second table)
ObjVA:
  .a16
  cmp #256
  php
  asl
  asl
  asl
  asl
  plp
  bcs :+
  adc #VR_OBJ
  rts
: adc #VR_OBJ2-$1000-1      ; (carry set: +1)
  rts
