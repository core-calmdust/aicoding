; GHOST TRAIN (SFC) — sprites: the OAM shadow, metasprite frames (tools/sprpack.js), their tile uploads
; OBJ tiles at VR_OBJ, 8×8 / 16×16 (OBSEL). An actor owns a "double row" of 32 tiles (8 pieces of 16×16); a frame is
; DMA'd into it when it changes.

.segment "BSS"
oam_prev: .res 2          ; sprites used last frame (the rest are hidden)
spr_x: .res 2             ; DrawFrame: the actor's screen position
spr_y: .res 2
spr_tile: .res 2          ; first tile of its double row
spr_attr: .res 2          ; OAM attribute byte (priority, palette base, no flips) in the high byte
.segment "ZEROPAGE"
spr_m: .res 2             ; DrawFrame: its pieces lie within −m … m−16 of the origin (0: 64, sprpack's bound); one call
SPRM_16 = 2
SPRM_32 = 4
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
  cmp #128
  bcs @nx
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
  lda t0                     ; (8×8 with x bit 8 clear: its high bits stay 0, as OamBegin left them)
  and #$FF00
  ora t3
  bne :+
  inc oam_n
  plx
  rts
:
  ; the high table: 2 bits a sprite (x bit 8, size), from a table by (n & 3, size, x bit 8)
  lda t3
  asl
  sta t4
  lda t0
  xba
  and #1
  ora t4
  sta t4
  lda oam_n
  and #3
  asl
  asl
  ora t4
  tax
  A8
  lda f:HIBT,x
  sta t4
  A16
  lda oam_n
  lsr
  lsr
  tax
  inc oam_n
  A8
  lda t4
  ora oam+512,x
  sta oam+512,x
  A16
@nx: plx
@no:
  rts
HIBT: .byte 0,1,2,3, 0,4,8,12, 0,16,32,48, 0,64,128,192

; DrawFrame: p0 = the frame (long), spr_x / spr_y = the actor's origin on screen, spr_tile, spr_attr. Puts its pieces
; (16×16) in order: piece k uses tile spr_tile + 2k (+32 after the 8th), palette spr_attr + its palette bit.
DrawFrame:
  AI16
  lda [p0]
  and #$FF
  bne :+
  stz spr_m
  rtl
: phx
  sta t5                     ; pieces left
  stz t6                     ; the piece's tile offset: 0, 2 … 14, then 32 …
  ldy #1
  ; well inside the screen (pieces within −m … m−16 of the origin; m = 64, sprpack's bound, unless the caller says):
  ; no clipping, no x bit 8 — x in [m, 256 − m), y in [m − 16, 224 − m)
  ldx spr_m
  stz spr_m
  lda spr_x
  sec
  sbc f:SPRM_X0,x
  cmp f:SPRM_X1,x
  bcs @slow
  lda spr_y
  sec
  sbc f:SPRM_Y0,x
  cmp f:SPRM_Y1,x
  bcs @slow
  lda oam_n
  cmp #128-16
  bcs @slow
  asl
  asl
  tax
  jmp DrawFast
@slow:
  lda oam_n
  asl
  asl
  tax                        ; (the OAM entry's bytes, kept in X; SprPut inlined)
@p:
  cpx #512
  bcc :+
  jmp @full
:
  lda [p0],y                 ; dx (signed byte)
  and #$FF
  eor #$80
  sec
  sbc #$80
  clc
  adc spr_x
  sta t0
  clc
  adc #16
  cmp #256+16
  bcs @off
  iny
  lda [p0],y                 ; dy
  and #$FF
  eor #$80
  sec
  sbc #$80
  clc
  adc spr_y
  sta t1
  clc
  adc #16
  cmp #224+16
  bcs @off1
  iny
  A8
  lda t0
  sta oam,x
  lda t1
  sta oam+1,x
  A16
  lda [p0],y                 ; palette 0/1 → attr bits 1-3 (palette) in the high byte
  and #$FF
  asl
  xba
  clc
  adc spr_attr
  sta t2
  lda t6
  clc
  adc spr_tile
  and #$1FF
  ora t2
  sta oam+2,x
  iny
  ; the high table: size 1, x bit 8, at (n & 3)
  phy
  phx
  txa
  and #$0C
  ora #2
  sta t4
  lda t0
  xba
  and #1
  ora t4
  sta t4
  txa
  lsr
  lsr
  lsr
  lsr
  tay
  ldx t4
  A8
  lda f:HIBT,x
  ora oam+512,y
  sta oam+512,y
  A16
  plx
  ply
  inx
  inx
  inx
  inx
  bra @n
@off: iny
@off1: iny
  iny
@n: lda t6
  inc a
  inc a
  bit #$0F                   ; (a double row of 8 done: past its bottom halves)
  bne :+
  clc
  adc #16
: sta t6
  dec t5
  beq @full
  jmp @p
@full:
  txa
  lsr
  lsr
  sta oam_n
  plx
  rtl

; DrawFrame's way for an actor well inside the screen: X = the first entry's bytes, Y = 1, t5 pieces (fit), t6 = 0
DrawFast:
  .a16
  .i16
  lda oam_n
  sta t4                     ; the first entry
  lda spr_attr
  xba
  sta t3                     ; (low byte: the attribute)
@p: A8
  lda [p0],y                 ; dx
  clc
  adc spr_x
  sta oam,x
  iny
  lda [p0],y                 ; dy
  clc
  adc spr_y
  sta oam+1,x
  iny
  lda [p0],y                 ; palette 0/1 → attr bits 1-3
  asl
  adc t3
  xba
  lda #0                     ; (B = the attribute, A = 0)
  A16
  sta t2
  lda t6
  clc
  adc spr_tile
  and #$1FF
  ora t2
  sta oam+2,x
  iny
  inx
  inx
  inx
  inx
  lda t6
  inc a
  inc a
  bit #$0F                   ; (a double row of 8 done: past its bottom halves)
  bne :+
  clc
  adc #16
: sta t6
  dec t5
  bne @p
  ; the size bits (16×16) of entries t4 … n − 1, a group of 4 at a time
  txa
  lsr
  lsr
  sta oam_n
  dec a
  sta t5                     ; the last
  and #3
  sta t1
  lda t5
  lsr
  lsr
  sta t6                     ; its group
  lda t4
  lsr
  lsr
  tay                        ; the first's group
  lda t4
  and #3
  tax
  A8
  lda f:SZ_FROM,x
  cpy t6
  bne @two
  sta t2
  ldx t1
  lda f:SZ_TO,x
  and t2
  ora oam+512,y
  sta oam+512,y
  bra @d
@two: ora oam+512,y
  sta oam+512,y
@mid: iny
  cpy t6
  beq :+
  lda #$AA
  sta oam+512,y
  bra @mid
: ldx t1
  lda f:SZ_TO,x
  ora oam+512,y
  sta oam+512,y
@d: A16
  plx
  rtl
SZ_FROM: .byte $AA, $A8, $A0, $80
SPRM_X0: .word 64, 16, 32  ; spr_m 0 (m = 64), SPRM_16, SPRM_32
SPRM_X1: .word 128, 224, 192
SPRM_Y0: .word 48, 0, 16
SPRM_Y1: .word 112, 208, 176
SZ_TO: .byte $02, $0A, $2A, $AA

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

; ObjVA: A = an OBJ tile (0-511) → its VRAM word address
ObjVA:
  .a16
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  rts
