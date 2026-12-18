; GHOST TRAIN (SFC) — the small things: items, checkpoints, the pop-up words and points, sparks, the HUD's sprites
; (game.js drawWorld's items / drawCP, stepFx, sparks, the pops, drawHud's lives / ticket / speed / route).
; Sprite palettes 6-7 (tools/misc.js): small 8×8 tiles from OT_SM, the checkpoint's frames sent into OT_CP as they change.

OT_CP = 288                  ; the checkpoint: pennant pieces 0-3, plate pieces 4-7
OT_SM = 320                  ; MISC_SM's 8×8 tiles
OT_IT = 384                  ; the items' frames: battery, candy, apple (one piece each)
A_P6 = $3C00                 ; priority 3, palette 6
A_P2 = $3400                 ; priority 3, palette 2 (the cart's: LampDraw)
A_P7 = $3E00
MAXPOP = 10
MAXFX = 32
; pop kinds
PK_GOTCHA = 0
PK_CHECK = 1
PK_POWER = 2
PK_ALL = 3
PK_1UP = 4
PK_SPEED = 5
PK_NUM = 6                   ; points, white
PK_NUMG = 7                  ; points, gold
PK_BIN = 8                   ; the boss's name as it comes (boss.s: its text in RAM)
PK_BFALL = 9                 ; and as it falls
PK_OUT = 10                  ; the bonus stage's OUT OF POWER!
PK_OK = 11                   ; a lesson's OK! (tut.s; its letters at OBJ 480-)
PK_TRY = 12                  ; and TRY AGAIN!
; spark colours
SC_8 = 0
SC_M = 1
SC_S = 2
SC_H = 3
SC_L = 4
SC_X = 5
SC_C = 6
SC_P = 7

.segment "BSS"
it_tile: .res 6              ; the battery, candy, apple frames in the pool
cp_pen: .res 2               ; the frames now in OT_CP ($FFFF none)
cp_pl: .res 2
pop_k: .res MAXPOP*2
pop_t: .res MAXPOP*2
pop_x: .res MAXPOP*2
pop_y: .res MAXPOP*2
pop_yf: .res MAXPOP*2
pop_v: .res MAXPOP*2         ; points (BCD, 4 digits) / unused
pop_v2: .res MAXPOP*2        ; the points' upper digits
fx_t: .res MAXFX*2
fx_hi: .res 2              ; (the last slot in use + 1) × 2: the loops stop there
fx_x: .res MAXFX*2
fx_xf: .res MAXFX*2
fx_y: .res MAXFX*2
fx_yf: .res MAXFX*2
fx_vx: .res MAXFX*2
fx_vy: .res MAXFX*2
fx_c: .res MAXFX*2
fx_ang: .res 2               ; frame × 40.74 (8.8): the sparks' turn (game.js: + S.frame radians)
shake: .res 2
.segment "CODE"

; ---- stage start (forced blank, after GhostLoad has filled the pool) ----
ThingsLoad:
  AI16
  lda #^MISC_SM
  sta t7
  lda #$80
  sta t6
  lda #VR_OBJ + OT_SM*16
  ldx #.loword(MISC_SM)
  ldy #MISC_SMN*32
  jsl VqPush
  jsl VqFlush
  stz gl_f
@i: lda gl_f
  ldx #.loword(SPR_ITEMS)
  ldy #^SPR_ITEMS
  sty t7
  jsl FramePtr
  lda gl_f                   ; the items' frames: fixed pieces at OT_IT (out of the pool the cards borrow)
  asl
  tax
  clc
  adc #OT_IT
  sta it_tile,x
  jsl FrameUpload
  jsl VqFlush
  inc gl_f
  lda gl_f
  cmp #3
  bne @i
  lda #$FFFF
  sta cp_pen
  sta cp_pl
  jmp ThingsClear
; no pops, no sparks (a new life)
ThingsClear:
  AI16
  ldx #0
: stz pop_t,x
  inx
  inx
  cpx #MAXPOP*2
  bne :-
  ldx #0
: stz fx_t,x
  inx
  inx
  cpx #MAXFX*2
  bne :-
  stz fx_hi
  stz shake
  rtl

; ---- the pops ----
; PopAdd: A = kind, X = world x, Y = world y; t0/t1 = points (BCD, low/high word) for PK_NUM(G)
PopAdd:
  .a16
  .i16
  sta t2
  stx t3
  sty t4
  ; a free slot, else the one closest to its end
  ldx #0
  ldy #0
  lda #$7FFF
  sta t5
@f: lda pop_t,x
  beq @got
  cmp t5
  bcs :+
  sta t5
  txy
: inx
  inx
  cpx #MAXPOP*2
  bne @f
  tyx
@got: lda t2
  sta pop_k,x
  lda t3
  sta pop_x,x
  lda t4
  sta pop_y,x
  stz pop_yf,x
  lda t0
  sta pop_v,x
  lda t1
  sta pop_v2,x
  ldy t2
  lda POP_T,y
  and #$FF
  sta pop_t,x
  jsl PopBuild
  rts
POP_T: .byte 40, 60, 60, 70, 80, 150, 50, 50, 120, 120, 100, 70, 90

; points pop: A = kind (PK_NUM / PK_NUMG), X, Y as PopAdd, t0/t1 the points
; the step: count down, rise 0.4 a frame for the first part
PopStep:
  .a16
  .i16
  lda tier_f
  beq :+
  dec tier_f
: ldx #0
@p: lda pop_t,x
  beq @n
  dec pop_t,x
  cmp #26
  bcc @n
  lda pop_yf,x
  sec
  sbc #102
  sta pop_yf,x
  bpl @n
  and #$FF
  sta pop_yf,x
  dec pop_y,x
@n: inx
  inx
  cpx #MAXPOP*2
  bne @p
  rts

; the words: string, then the font set (0 A, 1 B, 2 D) and the attribute
POP_S: .word .loword(PS_GOTCHA), .loword(PS_CHECK), .loword(PS_POWER), .loword(PS_ALL), .loword(PS_1UP), .loword(PS_SPEED), 0, 0, .loword(bt_in), .loword(bt_fall), .loword(PS_OUT), .loword(PS_OK), .loword(PS_TRY)
POP_SB: .word ^PS_GOTCHA, ^PS_GOTCHA, ^PS_GOTCHA, ^PS_GOTCHA, ^PS_GOTCHA, ^PS_GOTCHA, 0, 0, ^bt_in, ^bt_fall, ^PS_GOTCHA, ^PS_GOTCHA, ^PS_GOTCHA
POP_SET: .word .loword(TXT_B), .loword(TXT_B), .loword(TXT_D), .loword(TXT_A), .loword(TXT_A), .loword(TXT_D), .loword(TXT_A), .loword(TXT_A), .loword(bt_maps), .loword(bt_maps+64), .loword(TXT_D), .loword(TXT_TUT), .loword(TXT_TUT+64)
POP_SETB: .word ^TXT_B, ^TXT_B, ^TXT_D, ^TXT_A, ^TXT_A, ^TXT_D, ^TXT_A, ^TXT_A, ^bt_maps, ^bt_maps, ^TXT_D, ^TXT_TUT, ^TXT_TUT
POP_ATTR: .word A_P6, A_P7, A_P6, A_P7, A_P7, A_P7, A_P6, A_P7, A_P7, A_P7, A_P7, A_P7, A_P7
PS_GOTCHA: .byte "GOTCHA!", 0
PS_CHECK: .byte "CHECK!", 0
PS_POWER: .byte "POWER!", 0
PS_ALL: .byte "ALL CAUGHT!", 0
PS_1UP: .byte "1UP!", 0
PS_SPEED: .byte "SPEED UP!", 0
PS_OUT: .byte "OUT OF POWER!", 0
PS_OK: .byte "OK!", 0
PS_TRY: .byte "TRY AGAIN!", 0

; PcAt: A = a slot × 2 → X its glyphs' offset in PC_G (× 18)
PcAt:
  asl
  sta t6
  asl
  asl
  asl
  clc
  adc t6
  tax
  rts

PopDraw:
  .a16
  .i16
  ldx #0
@p: lda pop_t,x
  bne :+
  jmp @n
: phx
  txa
  jsr PcAt
  stx t5                     ; (its glyphs)
  lda f:PC_G,x
  sta pd_n
  sta t6                     ; (the count)
  ; centred: x0 = x − cam − (n × 8 − 1) / 2, y = y − cam − 8
  plx
  phx
  lda pd_n
  asl
  asl
  asl
  dec a
  lsr
  eor #$FFFF
  sec
  adc pop_x,x
  sec
  sbc cam_x+2
  sta pd_x
  lda pop_y,x
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP-8
  sta t1
  ldx t5
  ; the fast way: all of it on screen (x 0..256−8n, y 0..223) and room in the OAM → write it straight
  cmp #224
  bcs @slow
  lda pd_x
  bmi @slow
  lda pd_n
  beq @slow
  asl
  asl
  asl
  clc
  adc pd_x
  cmp #257
  bcs @slow
  lda pd_n
  clc
  adc oam_n
  cmp #129
  bcs @slow
  lda oam_n
  asl
  asl
  tay
  A8
@fc: lda f:PC_G+3,x          ; (its attribute byte: 0 a space)
  beq @fs
  sta oam+3,y
  lda f:PC_G+2,x
  sta oam+2,y
  lda pd_x
  sta oam,y
  lda t1
  sta oam+1,y
  iny
  iny
  iny
  iny
@fs: lda pd_x
  clc
  adc #8
  sta pd_x
  inx
  inx
  dec t6
  bne @fc
  A16
  tya
  lsr
  lsr
  sta oam_n
  bra @e
@slow:
@c: lda t6
  beq @e
  lda f:PC_G+2,x
  beq @sp
  sta t2
  lda pd_x
  sta t0
  stz t3
  phx
  jsr SprPut
  plx
@sp: lda pd_x
  clc
  adc #8
  sta pd_x
  inx
  inx
  dec t6
  bra @c
@e: plx
@n: inx
  inx
  cpx #MAXPOP*2
  beq :+
  jmp @p
: rts
.segment "BSS"
pd_s: .res 24
pd_n: .res 2
pd_x: .res 2
pd_attr: .res 2
pd_v: .res 4
.segment "CODE"

; ---- sparks (game.js sparks): A = colour, X = world x, Y = world y, t0 = how many ----
; (spark i: angle i / n of a turn plus the frame's, by a running sum; speed × 1.3 from TAB_S13; life 18 + (i % 3) × 4;
; the free slots searched on from the last)
Sparks:
  .a16
  .i16
  pha                        ; (frames running late: no new sparks — こあ「絵は減らしてよい」)
  lda f:ld_shed
  beq :+
  pla
  rts
: pla
  sta sp_c
  stx sp_x
  sty sp_y
  lda t0
  sta sp_n
  beq @x
  tax
  lda #$FFFF                 ; (a turn / n, 8.8)
  jsr Div16
  sta sp_i                   ; sp_i: the step; t1 the running angle (8.8), t0 the life (the count is in sp_n)
  stz t1
  lda #18
  sta t0
  ldx #0
@s: cpx #MAXFX*2             ; a free slot (on from the last: the bound first, fx_hi follows fx_t)
  bcs @x
  lda fx_t,x
  beq :+
  inx
  inx
  bra @s
@x: rts
: lda t1+1
  clc
  adc fx_ang+1
  and #$FF
  asl
  phx
  tax
  lda f:TAB_S13,x
  sec
  sbc #128
  tay                        ; (vy)
  txa
  clc
  adc #128                   ; (+ a quarter turn: the cosine)
  and #$1FF
  tax
  lda f:TAB_S13,x
  plx
  sta fx_vx,x
  tya
  sta fx_vy,x
  lda sp_x
  sta fx_x,x
  lda sp_y
  sta fx_y,x
  lda #128
  sta fx_xf,x
  sta fx_yf,x
  lda sp_c
  sta fx_c,x
  lda t0
  sta fx_t,x
  adc #4                     ; (carry clear)
  cmp #30
  bcc :+
  lda #18
: sta t0
  inx
  inx
  cpx fx_hi
  bcc :+
  stx fx_hi
: lda t1
  clc
  adc sp_i
  sta t1
  dec sp_n
  bne @s
  rts
.segment "BSS"
sp_c: .res 2
sp_x: .res 2
sp_y: .res 2
sp_n: .res 2
sp_i: .res 2
.segment "CODE"

; the sparks fly and fall (+0.06 a frame), and the frame's turn moves on
FxStep:
  .a16
  .i16
  lda th_fla                 ; THUNDERHEAD's flash counts down here, every frame (game.js stepFx: also while the cart dies)
  and #$FF
  beq :+
  dec th_fla
:
  lda fx_ang
  clc
  adc #10430                 ; 40.74 × 256
  sta fx_ang
  lda f:ld_shed              ; (frames running late: half the sparks a frame, by turns, each a double step)
  beq :+
  lda frame
  and #1
  asl
  ora #$8000
: sta t5
  ldx #0
  cpx fx_hi
  bne @f
  jmp @e
@f: lda fx_t,x
  bne :+
  jmp @n
: bit t5
  bpl @one
  txa
  eor t5
  and #2
  beq :+
  jmp @n
: lda fx_t,x                 ; (two steps: t − 2, x + 2 vx, y + 2 vy + g, vy + 2 g)
  dec a
  beq :+
  dec a
: sta fx_t,x
  lda fx_vx,x
  asl
  sta t6
  lda fx_vy,x
  asl
  clc
  adc #15
  sta t7
  lda fx_vy,x
  clc
  adc #30
  sta fx_vy,x
  bra @mv
@one: dec fx_t,x
  lda fx_vx,x
  sta t6
  lda fx_vy,x
  sta t7
  clc
  adc #15
  sta fx_vy,x
@mv: lda fx_xf,x             ; frac + v: the low byte stays, the whole pixels (signed) move it
  clc
  adc t6
  tay
  and #$FF
  sta fx_xf,x
  tya
  xba
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
  clc
: adc fx_x,x
  sta fx_x,x
  lda fx_yf,x
  clc
  adc t7
  tay
  and #$FF
  sta fx_yf,x
  tya
  xba
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
  clc
: adc fx_y,x
  sta fx_y,x
@n: inx
  inx
  cpx fx_hi
  beq @sh
  jmp @f
@sh: ldx fx_hi              ; (the slots run out at the top: the loops shorter)
  beq @e
  lda fx_t-2,x
  bne @e
  dex
  dex
  stx fx_hi
  bra @sh
@e: rts

; tile + attribute of a spark's colour (and '7' when it fades: t ≤ 8)
FX_TILE: .word OT_SM+TL_dot8|A_P7, OT_SM+TL_dot3|A_P7, OT_SM+TL_dots|A_P7, OT_SM+TL_dot4|A_P6, OT_SM+TL_dotl|A_P7, OT_SM+TL_dot2|A_P6, OT_SM+TL_dot2|A_P7
        .word OT_SM+TL_dot4|A_P7
FxDraw:
  .a16
  .i16
  lda f:ld_shed              ; (frames running late: half of them a frame, by turns)
  beq :+
  lda frame
  and #1
  asl
  ora #$8000
: sta t5
  ldx #0
  cpx fx_hi
  bne @f
  jmp @e
@f: lda fx_t,x
  bne :+
  jmp @n
: bit t5
  bpl :+
  txa
  eor t5
  and #2
  beq @n
:
  cmp #9
  bcs :+
  lda #OT_SM+TL_dot3|A_P6
  bra @t
: lda fx_c,x
  asl
  tay
  lda FX_TILE,y
@t: sta t2
  lda fx_x,x
  sec
  sbc cam_x+2
  sta t0
  lda fx_y,x
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta t1
  stz t3
  jsr SprPut
@n: inx
  inx
  cpx fx_hi
  bne @f
@e: rts

; ---- items (drawWorld): bobbing, the tickets turning ----
ItemsDraw:
  .a16
  .i16
  ldx it_i0
  txa
  asl
  sta t0
  asl
  adc t0
  inc a
  inc a
  tay
@i: txa
  cmp [items_p]
  bcc :+
  rts
: lda [items_p],y
  sec
  sbc cam_x+2
  cmp #256+16
  bmi :+
  rts
: sta id_x
  cmp #.loword(-16)
  bpl @in
  jmp @n
@in:
  lda it_got,x
  and #$FF
  beq @live
  jmp @n
@live:
  phx
  phy
  ; bob: round(sin((frame + i × 7) / 10) × 1.5)
  iny
  iny
  lda [items_p],y
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta id_y
  iny
  iny
  iny
  lda [items_p],y            ; its phase
  and #$FF
  clc
  adc it_ang+1
  and #$FF
  tax
  lda f:TAB_BOB,x
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc id_y
  sta id_y
  dey
  lda [items_p],y            ; kind
  and #$FF
  bne @f
  ; a ticket: 8×8, turning every 16 frames
  lda 3,s                    ; the item's number (pushed X)
  sta t0
  lda frame
  lsr
  lsr
  lsr
  lsr
  clc
  adc t0
  and #1
  beq :+
  lda #OT_SM+TL_ticket|A_P6
  bra :++
: lda #OT_SM+TL_ticket1|A_P6
: sta t2
  lda id_x
  sec
  sbc #4
  sta t0
  lda id_y
  sec
  sbc #3
  sta t1
  stz t3
  jsr SprPut
  bra @d
@f: dec a
  asl
  tax
  lda it_tile,x
  sta spr_tile
  txa
  lsr
  ldx #.loword(SPR_ITEMS)
  ldy #^SPR_ITEMS
  sty t7
  jsl FramePtr
  lda id_x
  sta spr_x
  lda id_y
  sta spr_y
  lda #A_P6
  sta spr_attr
  jsl DrawFrame
@d: ply
  plx
@n: inx
  tya
  clc
  adc #6
  tay
  jmp @i
.segment "BSS"
id_x: .res 2
id_y: .res 2
it_ang: .res 2               ; frame × 4.074 (8.8)
.segment "CODE"

; ---- checkpoints (drawCP): the pole, its knob, the pennant waving, the plate ----
CpDraw:
  .a16
  .i16
  lda it_ang
  clc
  adc #1043
  sta it_ang
  ldy #1
  stz cd_i
@c: lda [cps_p]
  and #$FF
  cmp cd_i
  bne :+
  rts
: lda [cps_p],y
  sec
  sbc cam_x+2
  cmp #.loword(-30)
  bmi @n
  cmp #256+30
  bpl @n
  sta cd_x
  iny
  iny
  lda [cps_p],y
  dey
  dey
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta cd_y
  phy
  jsr CpOne
  ply
  rts                        ; (one at a time: they are far apart)
@n: iny
  iny
  iny
  iny
  inc cd_i
  bra @c

; LampDraw: (LampDrawL, CODE1)
LampDraw:
  jsl LampDrawL
  rts

; DashDraw: the BIG JUMP signs' running lights (game.js: the bulbs where ((frame >> 2) + i) % 5 == 0 along the top and
; bottom edges, x − 34 + 5i at y − 59 and y − 31; the chevron (frame >> 3) % 3 at x − 28 + 7k, y − 45). The world has
; the sign with everything dark. Their list follows the gaps in cps_p: a count, then x, y of each sign's foot.
DashDraw:
  .a16
  .i16
  lda [cps_p]                ; skip the checkpoints, the lamps and the gaps
  and #$FF
  asl
  asl
  inc a
  tay
  ldx #2
@sk: lda [cps_p],y
  and #$FF
  asl
  asl
  sta t0
  tya
  sec                        ; (+ 1)
  adc t0
  tay
  dex
  bne @sk
  lda [cps_p],y
  and #$FF
  bne :+
  rts
: sta cd_i
  iny
@l: lda [cps_p],y            ; on screen at all? (the sign is 73 wide about x)
  sec
  sbc cam_x+2
  cmp #.loword(-40)
  bmi @n
  cmp #256+40
  bpl @n
  sta cd_x
  iny
  iny
  lda [cps_p],y
  dey
  dey
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  cmp #.loword(-8)
  bmi @n
  cmp #224+64
  bpl @n
  sta cd_y
  phy
  jsr DashOne
  ply
@n: iny
  iny
  iny
  iny
  dec cd_i
  bne @l
  rts
DashOne:
  .a16
  stz t3
  lda frame                  ; the chevron: k = (frame >> 3) % 3
  lsr
  lsr
  lsr
  sta WRDIVL
  A8
  lda #3
  sta WRDIVB
  A16
  lda cd_y
  sec
  sbc #45
  sta t1
  lda #OT_SM+TL_chev|A_P7
  sta t2
  lda RDMPYL                 ; (16 cycles since the write)
  asl
  asl
  asl
  sec
  sbc RDMPYL                 ; × 7
  clc
  adc cd_x
  sec
  sbc #28
  sta t0
  jsr SprPut
  lda frame                  ; the first lit bulb: i0 = (5 − (frame >> 2) % 5) % 5
  lsr
  lsr
  sta WRDIVL
  A8
  lda #5
  sta WRDIVB
  A16
  lda #OT_SM+TL_bulb|A_P7
  sta t2
  nop
  nop
  nop
  nop
  lda #5
  sec
  sbc RDMPYL
  cmp #5
  bcc :+
  lda #0
: sta cd_d                   ; (i0)
  asl
  asl
  adc cd_d                   ; × 5
  adc cd_x
  sec
  sbc #34
  sta cd_d                   ; screen x of bulb i0
@b: lda cd_y
  sec
  sbc #59
  sta t1
  lda cd_d
  sta t0
  jsr SprPut
  lda cd_y
  sec
  sbc #31
  sta t1
  jsr SprPut
  lda cd_d
  clc
  adc #25
  sta cd_d
  sec
  sbc cd_x
  cmp #.loword(-34+70)       ; (i < 14: x − 34 + 5i ≤ x + 31)
  bmi @b
  rts

.segment "BSS"
cd_i: .res 2
ld_a: .res 2                 ; (LampDraw: the tile and attributes, the offset to the tile's top-left)
ld_o: .res 2
cd_x: .res 2
cd_y: .res 2
cd_d: .res 2
.segment "CODE"
CpOne:
  .a16
  .i16
  stz cd_d
  lda cpi
  cmp cd_i
  beq :+
  bcc :+
  inc cd_d                   ; passed
: ; the knob (C or m) at x − 1, top − 4; top = y − 52
  lda cd_x
  dec a
  sta t0
  lda cd_y
  sec
  sbc #56
  sta t1
  lda cd_d
  beq :+
  lda #OT_SM+TL_knobd|A_P7
  bra :++
: lda #OT_SM+TL_knobu|A_P7
: sta t2
  stz t3
  jsr SprPut
  ; the pennant: phase (frame % 44) / 4, sent when it changes
  lda frame
  ldx #44
  jsr Div16
  txa
  lsr
  lsr
  ldx cd_d
  beq :+
  clc
  adc #11
: cmp cp_pen
  beq :+
  sta cp_pen
  ldx #.loword(SPR_CP)
  ldy #^SPR_CP
  sty t7
  jsl FramePtr
  lda #OT_CP
  jsl FrameUpload
: lda cp_pen
  ldx #.loword(SPR_CP)
  ldy #^SPR_CP
  sty t7
  jsl FramePtr
  lda cd_x
  sta spr_x
  lda cd_y
  sec
  sbc #52
  sta spr_y
  lda #OT_CP
  sta spr_tile
  lda #A_P6
  sta spr_attr
  jsl DrawFrame
  ; the plate: CHECK in l / m every 16 frames, or C once passed
  lda cd_d
  beq :+
  lda #24
  bra @pl
: lda frame
  lsr
  lsr
  lsr
  lsr
  and #1
  eor #1
  clc
  adc #22
@pl: cmp cp_pl
  beq :+
  sta cp_pl
  ldx #.loword(SPR_CP)
  ldy #^SPR_CP
  sty t7
  jsl FramePtr
  lda #OT_CP+8
  jsl FrameUpload
: lda cp_pl
  ldx #.loword(SPR_CP)
  ldy #^SPR_CP
  sty t7
  jsl FramePtr
  lda cd_x
  sta spr_x
  lda cd_y
  sec
  sbc #30
  sta spr_y
  lda #OT_CP+8
  sta spr_tile
  lda #A_P6
  sta spr_attr
  jsl DrawFrame
  ; the pole: 49 lines from top (7 tiles, the last overlapping), and its foot
  lda cd_y
  sec
  sbc #52
  sta cd_t
  ldy #0
@pole: lda cd_x
  sta t0
  tya
  asl
  asl
  asl
  cmp #48
  bcc :+
  lda #41
: clc
  adc cd_t
  sta t1
  lda #OT_SM+TL_pole|A_P6
  sta t2
  stz t3
  phy
  jsr SprPut
  ply
  iny
  cpy #7
  bne @pole
  lda cd_y
  sec
  sbc #3
  sta t1
  lda cd_x
  sec
  sbc #5
  sta t0
  lda #OT_SM+TL_footl|A_P6
  sta t2
  stz t3
  jsr SprPut
  lda cd_x
  clc
  adc #3
  sta t0
  lda #OT_SM+TL_footr|A_P6
  sta t2
  jmp SprPut
.segment "BSS"
cd_t: .res 2
.segment "CODE"

; ---- the HUD's sprites: lives (top), the ticket, the speed, the route (bottom) ----
; What they show is worked out first (hk_*); when it and the first OAM entry are as last frame, last frame's entries
; are copied back (≈3 lines; putting the 15 sprites is ≈20). They are all 8×8 and on screen: no high-table bits.
.segment "HIBSS"
hk_new: .res 10              ; lives icons, arrows, the arrows' tile, the marker's x (0: none), the first entry
hk_old: .res 10
hk_n: .res 2                 ; the entries kept
hk_oam: .res 16*4
.segment "CODE"
HudSprites:
  .a16
  .i16
  lda lives
  dec a
  bpl :+
  lda #0
: cmp #6
  bcc :+
  lda #5
: sta f:hk_new
  ; speed: n = round((vx − 0.6) × 2), 1-5; lit p (4+) or x, else '2'
  lda c_vx
  sec
  sbc #154
  asl
  clc
  adc #128
  jsr Asr8s
  cmp #1
  bpl :+
  lda #1
: cmp #6
  bmi :+
  lda #5
: sta f:hk_new+2
  ldy #OT_SM+TL_arrx|A_P7
  cmp #4
  bcc :+
  ldy #OT_SM+TL_arrp|A_P7
: tya
  sta f:hk_new+4
  ; the route's marker at 22 × x / goal
  lda #0
  sta f:hk_new+6
  lda st_goal
  beq @mk
  ldx #22
  jsr DivU8
  tax
  beq @mk
  lda c_x+1
  bpl :+
  lda #0
: jsr Div16
  cmp #23
  bcc :+
  lda #22
: clc
  adc #HUD_PRX
  sta f:hk_new+6
@mk: lda oam_n
  sta f:hk_new+8
  ; as last frame?
  ldx #8
: lda f:hk_new,x
  cmp f:hk_old,x
  bne @build
  dex
  dex
  bpl :-
  lda f:hk_n
  beq @r
  asl
  asl
  dec a
  pha
  lda oam_n
  asl
  asl
  clc
  adc #.loword(oam)
  tay
  pla
  ldx #.loword(hk_oam)
  phb
  mvn #^hk_oam, #^oam
  plb
  lda f:hk_n
  clc
  adc oam_n
  sta oam_n
@r: rts
@build:
  ldx #8
: lda f:hk_new,x
  sta f:hk_old,x
  dex
  dex
  bpl :-
  ; lives − 1 icons, up to 5, at 36 + 9i
  lda f:hk_new
  beq @tk
  sta t5
  lda #HUD_LVX
  sta t4
@lv: lda t4
  sta t0
  stz t1
  lda #OT_SM+TL_life|$3000|(LIFE_PAL<<9)
  sta t2
  stz t3
  jsr SprPut
  lda t4
  clc
  adc #9
  sta t4
  dec t5
  bne @lv
@tk: lda #HUD_TKX
  sta t0
  lda #218
  sta t1
  lda #OT_SM+TL_ticket|A_P6
  sta t2
  stz t3
  jsr SprPut
  lda f:hk_new+2
  sta t5
  lda f:hk_new+4
  sta t6
  lda #HUD_SPX
  sta t4
  ldx #0
@ar: lda t4
  sta t0
  lda #217
  sta t1
  lda t6
  cpx t5
  bcc :+
  lda #OT_SM+TL_arr2|A_P7
: sta t2
  stz t3
  phx
  jsr SprPut
  plx
  lda t4
  clc
  adc #7
  sta t4
  inx
  cpx #5
  bne @ar
  ; the route: a line of '3', the marker
  ldx #0
@rl: txa
  asl
  asl
  asl
  clc
  adc #HUD_PRX
  sta t0
  lda #218
  sta t1
  lda #OT_SM+TL_rail|A_P7
  sta t2
  stz t3
  phx
  jsr SprPut
  plx
  inx
  cpx #3
  bne @rl
  lda f:hk_new+6
  beq @d
  sta t0
  lda #218
  sta t1
  lda #OT_SM+TL_mark|A_P7
  sta t2
  stz t3
  jsr SprPut
@d: ; kept for next frame
  lda oam_n
  sec
  sbc f:hk_new+8
  sta f:hk_n
  beq :+
  asl
  asl
  dec a
  pha
  lda f:hk_new+8
  asl
  asl
  clc
  adc #.loword(oam)
  tax
  pla
  ldy #.loword(hk_oam)
  phb
  mvn #^oam, #^hk_oam
  plb
: rts

; ---- the events' effects ----
GOT_MAX = 128                ; ghosts a stage can number (S.gotG)
.segment "BSS"
got_g: .res GOT_MAX
cg_x: .res 2                 ; the caught ghost (whole pixels)
cg_y: .res 2
sp_k: .res 2                 ; AddScoreAt's pop: PK_NUM / PK_NUMG
tier_k: .res 2               ; the last ghost-count tier reached (tierFx)
tier_f: .res 2               ; its plaque's frames left
tc_m: .res 2
.segment "CODE"

; for the other banks (boss.s)
SparksL:
  jsr Sparks
  rtl
PopAddL:
  jsr PopAdd
  rtl
LifeCheckL:
  jsr LifeCheck
  rtl
; (enemy.s)
AddScoreAtL:
  jsr AddScoreAt
  rtl
SprPutL:
  jsr SprPut
  rtl
Rand16L:
  jsr Rand16
  rtl
TlAfterL:
  jsr TlAfter
  rtl
GFreeL:
  jsr GFree
  rtl
RingUpL:
  jsr RingUp
  rtl

; AddScoreAt: A = points (BCD word), X / Y = where its pop shows (world), sp_k its colour (addScore(n, x, y, c))
AddScoreAt:
  .a16
  .i16
  sta t0
  stz t1
  jsr AddScore
  lda sp_k
  jmp PopAdd

; the extra lives: 50000, 250000, 500000, 750000, 1000000, then no more (game.js EXT1 / EXTN / EXTLAST; BCD)
LifeCheck:
  .a16
  lda score+2
  cmp next_life+2
  bcc @r
  bne @y
  lda score
  cmp next_life
  bcc @r
@y: inc lives
  lda #$0025                 ; 250000 → 500000 → 750000 → 1000000
  ldy next_life+2
  cpy #$0005
  bne :+
  lda #$0020                 ; 50000 → 250000
: cpy #$0100
  bcc :+
  lda #$9999                 ; (the last: never again)
  sta next_life+2
  lda #0
: sed
  clc
  adc next_life+2
  sta next_life+2
  cld
  phx
  phy
  lda t0
  pha
  lda t1
  pha
  lda t2
  pha
  lda t3
  pha
  lda t4
  pha
  lda t5
  pha
  lda cam_x+2
  clc
  adc #124
  tax
  lda cam_y+2
  clc
  adc #80
  tay
  lda #PK_1UP
  jsr PopAdd
  SFX SFX_ONEUP
  pla
  sta t5
  pla
  sta t4
  pla
  sta t3
  pla
  sta t2
  pla
  sta t1
  pla
  sta t0
  ply
  plx
@r: rts

; after a catch (X = the ghost, cg_x / cg_y where): a pop pack all caught, a new ghost for the tiers, the sparks
CatchMore:
  .a16
  .i16
  lda g_k,x
  cmp #GK_POP
  bne @np
  lda g_pk,x
  asl
  tay
  lda pk_c,y
  inc a
  sta pk_c,y
  cmp g_pn,x
  bne @np
  phx
  lda #PK_NUMG
  sta sp_k
  lda cg_y
  sec
  sbc #34
  tay
  ldx cg_x
  lda #$1000
  jsr AddScoreAt
  lda cg_y
  sec
  sbc #44
  tay
  ldx cg_x
  lda #PK_ALL
  jsr PopAdd
  SFX SFX_ITEM
  plx
@np: lda f:tut_on              ; (a lesson: a catch counts toward its goal, no tiers: tut.s)
  beq :+
  lda g_k,x
  jsl TutCatchL
  bra @sp
: lda g_gi,x
  cmp #GOT_MAX
  bcs @sp
  tay
  lda got_g,y
  and #$FF
  bne @sp
  A8
  lda #1
  sta got_g,y
  A16
  inc uniq
  jsr TierCheck
@sp: lda #10
  sta t0
  lda #SC_L
  ldx cg_x
  ldy cg_y
  jmp Sparks

; a tier reached: the first k with max(1, ceil(total × (k + 1) / 5)) = uniq
TierCheck:
  .a16
  .i16
  ldy #0
  lda st_total
  sta tc_m
@k: lda tc_m
  clc
  adc #4
  ldx #5
  jsr DivU8
  cmp #0
  bne :+
  lda #1
: cmp uniq
  beq @hit
  lda tc_m
  clc
  adc st_total
  sta tc_m
  iny
  cpy #5
  bne @k
  rts
@hit: sty tier_k
  SFX SFX_TIER
  lda #120
  sta tier_f
  lda #24
  sta t0
  lda #SC_M
  ldx cg_x
  ldy cg_y
  jmp Sparks

; the cart's jump and landing (game.js stepCart events)
CartFx:
  .a16
  .i16
  lda c_y
  jsr Asr6s
  sta cf_y
  ; the sounds (stepPlay: jump, land, fork, and a clack a 16 px block when faster than 0.9)
  lda c_ev
  and #EV_FORK
  beq :+
  SFX SFX_FORK
: lda c_ev
  and #EV_CLACK
  beq :++
  lda c_vx
  cmp #231
  bmi :++
  lda frame
  and #32
  beq :+
  SFX SFX_CLACK
  bra :++
: SFX SFX_CLACK2
: lda c_ev
  and #EV_LAND
  beq :+
  SFX SFX_LAND
: lda c_ev
  and #EV_JUMP
  beq :+
  SFX SFX_JUMP
  lda #4
  sta t0
  lda c_x+1
  sec
  sbc #10
  tax
  ldy cf_y
  lda #SC_8
  jsr Sparks
: lda c_ev
  and #EV_LAND
  beq @r
  lda #5
  sta t0
  lda c_x+1
  sec
  sbc #6
  tax
  ldy cf_y
  lda #SC_M
  jsr Sparks
  lda shake
  cmp #2
  bcs @r
  lda #2
  sta shake
@r: rts
.segment "BSS"
cf_y: .res 2
.segment "CODE"

.segment "CODE1"
; PopBuild: X = a new pop's slot × 2 → its glyphs (tile | attribute, 0 a space) in PC_G once, not each frame. Keeps X,
; p0 and p1 (the callers' pointers: the boss's poses)
PC_G = $7FDE88               ; per pop 36 bytes: n, then 17 glyphs (bank $7F's spare block, after flow.s's ld_*)
PopBuild:
  .a16
  .i16
  lda p0
  pha
  lda p0+2
  pha
  lda p1
  pha
  lda p1+2
  pha
  phx
  lda pop_k,x
  asl
  tay
  lda POP_SET,y
  sta p1                     ; the font map
  lda POP_SETB,y
  sta p1+2
  lda POP_ATTR,y
  sta pd_attr
  lda POP_S,y
  bne @str
  ; points: the BCD digits without leading zeros
  lda pop_v2,x
  sta pd_v+2
  lda pop_v,x
  sta pd_v
  jsr BcdToPd
  bra @have
@str: sta p0
  lda POP_SB,y
  sta p0+2
  ldy #0
: lda [p0],y
  and #$FF
  A8
  sta pd_s,y
  A16
  beq :+
  iny
  cpy #17
  bne :-
: sty pd_n
@have:
  lda 1,s                    ; (× 18: PcAt)
  asl
  sta t6
  asl
  asl
  asl
  clc
  adc t6
  tax
  lda pd_n
  sta f:PC_G,x
  ldy #0
@c: cpy pd_n
  beq @e
  lda pd_s,y
  and #$FF
  cmp #' '
  bne :+
  lda #0
  bra @w
: sbc #32
  phy
  tay
  lda [p1],y
  ply
  and #$FF
  clc
  adc #OT_SM
  ora pd_attr
@w: sta f:PC_G+2,x
  inx
  inx
  iny
  bra @c
@e: plx
  pla
  sta p1+2
  pla
  sta p1
  pla
  sta p0+2
  pla
  sta p0
  rtl
; pd_v (BCD) → pd_s digits, no leading zeros
BcdToPd:
  .a16
  .i16
  ldx #0                     ; output
  ldy #3                     ; the byte, from the top
  A8
@d: lda pd_v,y
  lsr
  lsr
  lsr
  lsr
  bne @h
  cpx #0
  beq @l
@h: ora #'0'
  sta pd_s,x
  inx
@l: lda pd_v,y
  and #$0F
  bne @o
  cpx #0
  bne @o
  cpy #0
  bne @nx
@o: ora #'0'
  sta pd_s,x
  inx
@nx: dey
  bpl @d
  A16
  stx pd_n
  rts
.segment "CODE"

.segment "CODE1"
; LampDraw: the warning lamps by the broken rails blink slowly (game.js: 32 frames, lit for the first 16; the world's
; picture is the lit lamp, so only the dark half is drawn, a sprite over the lamp's head). Their list follows the
; checkpoints' in cps_p: a count, then x, y of each lamp's centre.
LampDrawL:
  .a16
  .i16
  lda #OT_SM+TL_lampoff|A_P6
  sta ld_a
  lda #3
  sta ld_o
  lda frame
  and #16
  bne @go
  ; the lit half on a dark stage (game.js drawDark: a hole round the lit lamp): the world's lamp is dimmed with the rest,
  ; so its lit head is put over it as a sprite in the cart's palette (2: the colour math never touches OBJ palettes
  ; 0-3). The checkpoint's knob tile is that head (a disc r 2 of index 3 with a glint of 6: 'p' and '7' in the cart's
  ; palette; pack.js checks it)
  lda st_flags
  and #1
  bne :+
  rtl
: lda #OT_SM+TL_knobu|A_P2
  sta ld_a
  lda #2
  sta ld_o
@go: lda [cps_p]
  and #$FF
  asl
  asl
  inc a
  tay
  lda [cps_p],y
  and #$FF
  sta cd_i
  iny
@l: lda cd_i
  bne :+
  rtl
: dec cd_i
  lda [cps_p],y
  sec
  sbc cam_x+2
  sec
  sbc ld_o
  cmp #.loword(-8)
  bmi @n
  cmp #256
  bpl @n
  sta t0
  iny
  iny
  lda [cps_p],y
  dey
  dey
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sec
  sbc ld_o
  cmp #.loword(-8)
  bmi @n
  cmp #224
  bpl @n
  sta t1
  lda ld_a
  sta t2
  stz t3
  phy
  jsl SprPutL
  ply
@n: iny
  iny
  iny
  iny
  bra @l

.segment "CODE"
