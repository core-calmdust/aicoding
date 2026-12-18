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
  lda #^SPR_GHOSTS_PAL       ; (a dark stage: the ghosts' darker copy, pack.js)
  sta t7
  ldx #.loword(SPR_GHOSTS_PAL)
  lda st_flags
  and #1
  beq :+
  lda #^SPR_GHOSTS_PAL_DK
  sta t7
  ldx #.loword(SPR_GHOSTS_PAL_DK)
: lda #192
  ldy #64
  jsl DmaCgram
  lda #^MISC_PAL
  sta t7
  lda #224
  ldx #.loword(MISC_PAL)
  ldy #64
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
  lda in_new                 ; (a press: the click, or the dud of a flat cell)
  and #PAD_LIGHT
  beq @np
  lda bat
  beq :+
  SFX SFX_CLICK
  bra @np
: SFX SFX_DUD
@np:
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
  lda mode                   ; (a miss but a fall: the close-up, ouch.s)
  cmp #M_DYING
  bne :+
  lda why
  cmp #WHY_FALL
  beq :+
  jsl OuchDraw
  bcc :+
  rtl
: ; blink while invulnerable after a miss
  lda c_inv
  beq :+
  lsr
  lsr
  lsr
  bcc :+
  rtl
: jsr WheelSparks
  ; the lean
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
  lda #SPRM_32               ; (the cart's pieces: −17 … 16, −24 … 0)
  sta spr_m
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

; WheelSparks (browser PR 6634, drawCart): when she races (vx > FAST − 0.15) or brakes hard (← held, vx > SLOW + 0.3) on
; the rail, a few hot dots are kicked back from each wheel (x − 12, x + 8): dot i of a wheel is born every 10 frames
; (frame + 2i) % 10 = its age, flies back 1.2-3 px and up 0.4-1.3 px a frame and falls (+0.09 age²); h (game.js hsh)
; from SPK_H, 0.8 of them shown. '7' 2 px, 'l' (2 px at age 2), then 'm' (the browser's last 'n' has no sprite colour).
WheelSparks:
  .a16
  .i16
  lda f:ld_shed              ; (frames running late: they rest)
  bne @no
  lda mode
  cmp #M_PLAY
  bne @no
  lda c_rail
  bmi @no
  lda st_fast
  sec
  sbc #38
  cmp c_vx
  bcc @go
  lda in_bits
  bit #PAD_LEFT
  beq @no
  lda st_slow
  clc
  adc #77
  cmp c_vx
  bcc @go
@no: rts
@go: lda frame
  sta WRDIVL
  A8
  lda #10
  sta WRDIVB
  A16
  stz t3
  lda #.loword(-12)
  sta ws_wx
  lda #38                    ; (wx + 50)
  sta ws_k
  nop
  nop
  nop
  nop
  nop
  lda RDMPYL
  sta ws_m                   ; frame % 10
@wheel:
  stz ws_i
@dot: lda ws_i               ; (half the dots a frame, by turns: they twinkle, and the frame keeps its time)
  eor frame
  eor ws_wx
  lsr
  bcc :+
  jmp @next
: lda ws_i                   ; age = (frame + 2i) % 10
  asl
  clc
  adc ws_m
  cmp #10
  bcc :+
  sbc #10
: sta ws_age
  lda frame                  ; h = SPK_H[(born + 31i + wx + 50) & 255]
  sec
  sbc ws_age
  clc
  adc ws_k
  sta t4
  lda ws_i
  asl
  asl
  asl
  asl
  asl
  sec
  sbc ws_i
  clc
  adc t4
  and #$FF
  tax
  lda f:SPK_H,x
  and #$FF
  cmp #205
  bcs @next
  sta ws_h
  ; x: x + wx − 1 − age × (1.2 + 1.8h)
  lsr
  lsr
  lsr
  lsr
  sta t4
  asl
  asl
  asl
  sec
  sbc t4
  sec
  sbc t4                     ; (h × 13 / 16 ≈ 0.8h)
  clc
  adc ws_h
  adc #307
  jsr @mul                   ; × age / 256
  sta t4
  lda c_sx
  clc
  adc ws_wx
  dec a
  sec
  sbc t4
  sta t0
  ; y: y − 1 − age × (0.4 + 0.9h) + 0.09 age²
  lda ws_h
  lsr
  lsr
  lsr
  sta t4
  lda ws_h
  sec
  sbc t4
  clc
  adc #102
  jsr @mul
  sta t4
  lda ws_age
  asl
  tax
  lda f:SPK_FALL,x
  sec
  sbc t4
  clc
  adc c_sy
  dec a
  sta t1
  ; the dot's colour and width by age
  lda ws_age
  asl
  tax
  lda f:SPK_TILE,x
  sta t2
  jsr SprPut
@next:
  inc ws_i
  lda ws_i
  cmp #5
  bcs :+
  jmp @dot
: lda ws_wx
  bpl :+
  lda #8
  sta ws_wx
  lda #58
  sta ws_k
  jmp @wheel
: rts
@mul: ; A (≤ 700) × age / 256 (age ≤ 9): the PPU's multiplier (as boss.s MulF2)
  A8
  sta M7A
  xba
  sta M7A
  lda ws_age
  sta M7B
  A16
  lda MPYM
  rts
SPK_FALL: .word 0, 0, 0, 1, 1, 2, 3, 4, 6, 7          ; 0.09 age²
SPK_TILE: .word OT_SM+TL_bulb|A_P7, OT_SM+TL_bulb|A_P7, OT_SM+TL_dotlw|A_P7, OT_SM+TL_dotl|A_P7, OT_SM+TL_dotl|A_P7
          .word OT_SM+TL_dot3|A_P7, OT_SM+TL_dot3|A_P7, OT_SM+TL_dot3|A_P7, OT_SM+TL_dot3|A_P7, OT_SM+TL_dot3|A_P7
SPK_H:
  .byte 150,133,85,180,45,79,119,236,227,196,211,23,107,39,171,77
  .byte 249,94,160,9,174,44,1,87,243,182,115,148,18,52,23,185
  .byte 31,146,146,130,12,133,100,46,60,169,165,65,162,213,36,149
  .byte 239,67,174,191,116,251,84,200,245,88,0,252,213,183,190,127
  .byte 13,182,195,251,60,205,251,172,119,159,91,166,8,218,155,229
  .byte 53,145,2,175,217,252,42,161,149,137,44,202,174,69,111,189
  .byte 246,105,119,248,142,250,41,43,8,66,158,187,133,254,139,8
  .byte 77,111,205,240,240,163,209,117,28,103,76,103,16,188,155,36
  .byte 91,86,54,175,121,35,29,171,67,143,217,147,203,238,253,183
  .byte 6,211,36,214,16,1,50,225,220,142,222,165,38,103,123,64
  .byte 45,143,53,215,213,188,71,178,80,59,63,249,3,180,1,180
  .byte 226,164,3,229,152,138,255,209,108,64,201,240,211,165,89,93
  .byte 175,1,175,205,253,105,14,91,182,116,3,97,218,3,69,92
  .byte 120,107,162,6,27,85,133,143,123,249,30,45,218,251,236,91
  .byte 218,118,192,141,216,201,101,239,91,154,244,158,115,179,238,11
  .byte 16,31,122,216,90,59,245,189,68,8,169,127,223,102,177,53
.segment "ZEROPAGE"            ; (the low BSS is full)
ws_wx: .res 2
ws_k: .res 2
ws_m: .res 2
ws_i: .res 2
ws_age: .res 2
ws_h: .res 2
.segment "CODE"
