; GHOST TRAIN (SFC) — play: the loop, the camera, the cart's sprites (game.js stepPlay / stepCam / drawCart)

CARTX = 64                ; the cart's place on screen (browser 100 of 320; 192 px ahead of it here)
CAMY = 124                ; the cart's height on the world lines (browser 132 of 212)
VIEWH = 199               ; world lines on screen
PAD_JUMP = PAD_B
PAD_LIGHT = PAD_Y|PAD_A
; OBJ tiles: double rows (32 tiles each)
OT_STELLA = 0
OT_CART = 32
OT_ARM = 64

.segment "BSS"
aim: .res 2               ; the flashlight's aim in 1/100 rad (AIM.u -72, n -20, d 32)
lit: .res 2
f_stella: .res 2          ; frames in VRAM ($FFFF = none)
f_cart: .res 2
f_arm: .res 2
ang_k: .res 2             ; the cart's lean (-11 … 11)
c_sx: .res 2              ; the cart on screen
c_sy: .res 2
.segment "CODE"

GameStart:
  AI16
  jsl ScreenOff
  jsl VideoInit
  jsl HdmaInit
  lda #0
  jsl StageLoad
  jsl SprLoad
  jsl GhostLoad
  lda #0
  jsl CartSpawn
  jsl CamSnap
  jsl StageScrollNow
  jsl ScreenOn
@loop:
  AI16
  lda pad
  sta in_bits
  lda pad_new
  sta in_new
  and #PAD_LIGHT
  beq :+
  stz chain                  ; a new press of the light starts a new chain
:
  jsl CartStep
  jsl Light
  jsl BatStep
  jsl CamStep
  jsl WaveStep
  jsl StageScroll
  jsl OamBegin
  jsl DrawCart
  jsl BeamBuild
  jsl GhostStep
  jsl GhostDraw
  jsl OamEnd
  inc frame
  jsl WaitFrame
  bra @loop

; the sprite palettes, and nothing in VRAM yet
SprLoad:
  AI16
  lda #^SPR_STELLA_PAL
  sta t7
  lda #128
  ldx #.loword(SPR_STELLA_PAL)
  ldy #64
  jsl DmaCgram
  lda #^SPR_CART_PAL
  sta t7
  lda #160
  ldx #.loword(SPR_CART_PAL)
  ldy #32
  jsl DmaCgram
  lda #^SPR_ARM_PAL
  sta t7
  lda #176
  ldx #.loword(SPR_ARM_PAL)
  ldy #32
  jsl DmaCgram
  lda #^SPR_GHOSTS_PAL
  sta t7
  lda #192
  ldx #.loword(SPR_GHOSTS_PAL)
  ldy #64
  jsl DmaCgram
  lda #^SPR_ITEMS_PAL
  sta t7
  lda #224
  ldx #.loword(SPR_ITEMS_PAL)
  ldy #32
  jsl DmaCgram
  lda #^RING_PAL
  sta t7
  lda #240
  ldx #.loword(RING_PAL)
  ldy #32
  jsl DmaCgram
  lda #$FFFF
  sta f_stella
  sta f_cart
  sta f_arm
  lda #.loword(-20)
  sta aim
  stz lit
  lda #BAT_FULL
  sta bat
  rtl

; the flashlight's aim follows ↑ / ↓ (0.12 rad a frame); the light is on while its button is held
Light:
  AI16
  lda #.loword(-20)
  ldx in_bits
  txa
  bit #PAD_UP
  beq :+
  lda #.loword(-72)
  bra @w
: bit #PAD_DOWN
  beq :+
  lda #32
  bra @w
: lda #.loword(-20)
@w: sec
  sbc aim
  bmi @neg
  cmp #12
  bcc @add
  lda #12
  bra @add
@neg: cmp #.loword(-12)
  bcs @add
  lda #.loword(-12)
@add: clc
  adc aim
  sta aim
  stz lit
  lda in_bits
  and #PAD_LIGHT
  beq :+
  lda bat
  beq :+
  inc lit
: rtl

; the camera: the cart at CARTX, eased (0.12 / 0.08 of the gap a frame), as stepCam
CamSnap:
  AI16
  jsr CamTarget
  lda t0
  sta cam_x+2
  stz cam_x
  lda t1
  sta cam_y+2
  stz cam_y
  rtl
; t0 = target x, t1 = target y (whole pixels)
CamTarget:
  .a16
  .i16
  ; x: C.x - CARTX + (C.vx - 1.6) × 18
  lda c_vx
  sec
  sbc #410
  ldx #18*256
  jsr MulS16                 ; (8.8 × 18) → 8.8
  jsr Asr8s
  clc
  adc c_x+1
  sec
  sbc #CARTX
  sta t0
  ; y: clamp(0, H - VIEWH, C.y - CAMY)
  lda c_y
  jsr Asr6s
  sec
  sbc #CAMY
  bpl :+
  lda #0
: sta t1
  lda st_h
  sec
  sbc #VIEWH
  bpl :+
  lda #0
: cmp t1
  bpl :+
  sta t1
: rts
Asr8s:
  .a16
  xba
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: rts
Asr6s:
  .a16
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  rts

CamStep:
  AI16
  jsr CamTarget
  ; x: d (8.8, clamped to ±127 px) × 31 → 16.16
  lda t0
  sec
  sbc cam_x+2
  jsr Clamp127
  xba
  sta t2
  lda cam_x+1
  and #$FF
  sta t3
  lda t2
  and #$FF00
  sec
  sbc t3                     ; d × 256 - the fraction's top byte
  ldx #31
  jsr MulS16
  lda m_r
  clc
  adc cam_x
  sta cam_x
  lda m_r+2
  adc cam_x+2
  sta cam_x+2
  ; y: × 20
  lda t1
  sec
  sbc cam_y+2
  jsr Clamp127
  xba
  and #$FF00
  sta t2
  lda cam_y+1
  and #$FF
  sta t3
  lda t2
  sec
  sbc t3
  ldx #20
  jsr MulS16
  lda m_r
  clc
  adc cam_y
  sta cam_y
  lda m_r+2
  adc cam_y+2
  sta cam_y+2
  rtl
Clamp127:
  .a16
  bmi @n
  cmp #127
  bcc :+
  lda #127
: rts
@n: cmp #.loword(-127)
  bcs :+
  lda #.loword(-127)
: rts

; the cart, its rider and her arm (drawCart): the lean from the rail's slope, or from the flight in the air
DrawCart:
  AI16
  ; screen position
  lda c_x+1
  sec
  sbc cam_x+2
  sta c_sx
  lda c_y
  jsr Asr6s
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta c_sy
  ; blink while invulnerable after a miss
  lda c_inv
  beq :+
  dec c_inv
  lsr
  lsr
  lsr
  bcc :+
  rtl
: ; the lean
  lda c_rail
  bmi @air
  lda c_s
  jsr Asr2
  cmp #$8000
  bcc :+
  cmp #.loword(-100)
  bcs @sk
  lda #.loword(-100)
  bra @sk
: cmp #100
  bcc @sk
  lda #100
@sk: clc
  adc #100
  tax
  lda f:TAB_ANGS,x
  bra @k
@air:
  lda c_vx
  lsr
  lsr
  tax
  lda c_vy
  php
  bpl :+
  eor #$FFFF
  inc a
: asl
  asl
  asl
  asl
  jsr DivU8
  cmp #128
  bcc :+
  lda #127
: tax
  lda f:TAB_ANGA,x
  plp
  bpl @k
  and #$FF
  eor #$FF
  inc a
@k: and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: sta ang_k
  ; --- the cart (in front): frame (k+11)×2 + wheels
  lda ang_k
  clc
  adc #11
  asl
  sta t0
  lda c_rail
  bmi :+
  lda frame
  lsr
  lsr
  and #1
  ora t0
  sta t0
: lda t0
  cmp f_cart
  beq :+
  sta f_cart
  ldx #.loword(SPR_CART)
  ldy #^SPR_CART
  sty t7
  jsl FramePtr
  lda #OT_CART
  jsl FrameUpload
: lda f_cart
  ldx #.loword(SPR_CART)
  ldy #^SPR_CART
  sty t7
  jsl FramePtr
  lda #OT_CART
  sta spr_tile
  lda #$3400                 ; priority 3, palette 2
  sta spr_attr
  lda c_sx
  sta spr_x
  lda c_sy
  sta spr_y
  jsl DrawFrame
  ; --- her arm and the flashlight
  lda aim
  clc
  adc #72
  A8
  sta WRMPYA
  lda #37
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  clc
  adc #128
  xba
  and #$FF
  asl
  ora lit
  cmp f_arm
  beq :+
  sta f_arm
  ldx #.loword(SPR_ARM)
  ldy #^SPR_ARM
  sty t7
  jsl FramePtr
  lda #OT_ARM
  jsl FrameUpload
: lda f_arm
  ldx #.loword(SPR_ARM)
  ldy #^SPR_ARM
  sty t7
  jsl FramePtr
  lda #OT_ARM
  sta spr_tile
  lda #$3600
  sta spr_attr
  lda ang_k
  clc
  adc #11
  asl
  tax
  lda f:TAB_ARM,x
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc c_sx
  sta spr_x
  lda f:TAB_ARM+1,x
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc c_sy
  sta spr_y
  jsl DrawFrame
  ; --- Stella: (k+11)×7 + variant (lumi 0/1, blink 2/3, jump 4, jump blink 5, ouch 6)
  jsr Blink
  sta t1
  lda c_rail
  bmi @sa
  lda t1
  asl                        ; 0 / 2
  sta t1
  ; the bump: a dot lower every other 8 frames when fast
  lda c_vx
  cmp #513
  bcc @sv
  lda frame
  lsr
  lsr
  lsr
  and #1
  ora t1
  sta t1
  bra @sv
@sa: lda t1
  clc
  adc #4
  sta t1
@sv: lda ang_k
  clc
  adc #11
  sta t0
  asl
  asl
  asl
  sec
  sbc t0                     ; ×7
  clc
  adc t1
  cmp f_stella
  beq :+
  sta f_stella
  ldx #.loword(SPR_STELLA)
  ldy #^SPR_STELLA
  sty t7
  jsl FramePtr
  lda #OT_STELLA
  jsl FrameUpload
: lda f_stella
  ldx #.loword(SPR_STELLA)
  ldy #^SPR_STELLA
  sty t7
  jsl FramePtr
  lda #OT_STELLA
  sta spr_tile
  lda #$3000
  sta spr_attr
  lda c_sx
  sta spr_x
  lda c_sy
  sta spr_y
  jsl DrawFrame
  rtl

; blinkAt(frame): 1 while her eyes are shut
Blink:
  .a16
  lda frame
  ldx #0
@m: cmp #420
  bcc :+
  sbc #420
  bra @m
: cmp #70
  bcc @no
  cmp #78
  bcc @y
  cmp #200
  bcc @no
  cmp #208
  bcc @y
  cmp #214
  bcc @no
  cmp #222
  bcc @y
  cmp #330
  bcc @no
  cmp #338
  bcc @y
@no: lda #0
  rts
@y: lda #1
  rts
