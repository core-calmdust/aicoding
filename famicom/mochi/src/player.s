; PETTANTAN! (Famicom) — Pyon's movement, one 60 Hz step. A line-by-line port of tools/phys.js step()
; (itself the arcade physics.js in 8.8 fixed point). Inputs: in_bits (held) / in_new (pressed). Events in p_ev.
ST_GROUND = 0
ST_AIR    = 1
ST_LAD    = 2
ST_POLE   = 3
EV_JUMP   = $01
EV_LAND   = $02
EV_STEP   = $04
EV_SPRING = $08
EV_CLIMB  = $10
EV_DROP   = $20
EV_GRAB   = $40
EV_PIT    = $80

K_WALK      = 410
K_WALK_ST   = 179
K_ACC       = 77
K_DEC       = 72
K_SKID      = 115
K_AIR_ACC   = 77
K_AIR_DRAG  = 10
K_JUMP      = 1178
K_JUMP_ST   = 883
K_G_UP      = 92
K_G_APEX    = 46
K_G_CUT     = 218
K_G_DOWN    = 141
K_MAXFALL   = 1280
K_APEX_UP   = -230
K_APEX_DN   = 179
; the jump pad, as the arcade (physics.js SPRING 4.75 with its own gravity: up 0.21, near the apex 0.13, down
; 0.34, at most 3.8 a frame; ~52 px, apex at 24 f, on the floor above at 37 f)
K_SPRING    = 1216
K_GS_UP     = 54
K_GS_APEX   = 33
K_GS_DOWN   = 87
K_SPR_MAXF  = 973
K_CLIMB     = 294
K_POLE_HOP  = 783
K_POLE_DROP = 128
K_DROP      = 154
K_SKIDV     = -154
K_CONV      = 141

; signed 16-bit compare: N set when a < b
.macro CMPS16 aa, bb
  .local @ok
  lda aa
  cmp bb
  lda aa+1
  sbc bb+1
  bvc @ok
  eor #$80
@ok:
.endmacro

.segment "BSS"
pw_want:  .res 2
pw_maxv:  .res 2
pw_acc:   .res 2
pw_nx:    .res 2
pw_ny:    .res 2
pw_y0:    .res 2
pw_car:   .res 2       ; carry x (8.8 signed)
pw_cary:  .res 1       ; carry y (px signed)
pw_sup:   .res 1       ; kind under her at the start of the step (0 none)
pw_supcl: .res 1
pw_stk:   .res 1       ; on sticky mochi
pw_tmp:   .res 2
pw_row:   .res 1
pw_px:    .res 1
spr_hit:  .res MAXSPR  ; spring squash timers (drawn by the game)
tnear:    .res 4       ; read by the site's touch lever: 'T' 'N', near (mark_near), a count of play frames

.segment "GAME"
; mark_near: the site's touch lever (arcade/retro/app.js, the left half of a phone's screen) reads tnear from work RAM:
; 'T' 'N', then 1 where up or down does something (a ladder to climb or step down, a pole, or already on one), then a
; count of play frames (a stale mark is not taken once the count stops). It turns up / down more readily there, as
; BITBOX ARCADE's touchNear (こあ2 2026-12-15「スマホコンソール…ぺったんのハシゴに上りづらい」). After player_step.
mark_near:
  lda #'T'
  sta tnear
  lda #'N'
  sta tnear+1
  inc tnear+3
  lda p_st
  cmp #ST_LAD
  bcs @one                  ; ST_LAD, ST_POLE
  jsr set_sup_xy
  lda p_st
  bne @pole                 ; in the air: only a pole
  jsr ladder_at
  bcc @below
  jsr ladder_span           ; not at its top already: top < y
  lda lv_t1
  cmp p_y+1
  bcc @one
  bne @below
  lda p_y
  bne @one
@below:
  jsr ladder_below
  bcs @one
@pole:
  jsr pole_at
  bcs @one
  lda #0
  .byte $2c                 ; (bit abs: skips the lda #1)
@one:
  lda #1
  sta tnear+2
  rts
player_step:
  lda #0
  sta p_ev
  ; dx, dy
  lda #0
  sta in_dx
  sta in_dy
  lda in_bits
  and #BTN_R
  beq :+
  inc in_dx
: lda in_bits
  and #BTN_L
  beq :+
  dec in_dx
: lda in_bits
  and #BTN_D
  beq :+
  inc in_dy
: lda in_bits
  and #BTN_U
  beq :+
  dec in_dy
:
  ; jump buffer
  lda in_new
  and #BTN_A
  beq @nobuf
  lda #8
  sta p_buf
  jmp @buf
@nobuf:
  lda p_buf
  beq @buf
  dec p_buf
@buf:
  lda in_dx
  beq :+
  sta p_face
:
  lda p_st
  cmp #ST_LAD
  bne :+
  jmp st_ladder
: cmp #ST_POLE
  bne :+
  jmp st_pole
:
  ; ---- standing / in the air ----
  lda #0
  sta pw_sup
  sta pw_stk
  lda #$ff
  sta pw_supcl
  lda p_st
  bne @nosup
  jsr sup_here
  sta pw_sup
  lda sup_cloud
  sta pw_supcl
  lda pw_sup
  cmp #TK_STICKY
  bne @nosup
  inc pw_stk
@nosup:
  ; enter a ladder (up: one she overlaps; down: one whose top she stands on)
  lda p_st
  bne @noladder
  lda in_bits
  and #BTN_U|BTN_D
  beq @noladder
  jsr set_sup_xy
  lda in_bits
  and #BTN_U
  beq @ldown
  jsr ladder_at
  bcc @noladder
  jsr ladder_span           ; must not be at its top already: top*256 < y
  lda lv_t1
  cmp p_y+1
  bcc @lgo
  bne @noladder
  lda p_y
  beq @noladder
  jmp @lgo
@ldown:
  jsr ladder_below
  bcc @noladder
@lgo:
  lda lv_t0
  sta p_ladc
  lda #ST_LAD
  sta p_st
  jsr x_to_ladder
  lda #0
  sta p_vx
  sta p_vx+1
  lda in_bits
  and #BTN_D
  beq :+
  inc p_y+1
: rts
@noladder:
  ; grab a pole (up held, not just after leaving one)
  lda p_grab
  beq :+
  dec p_grab
: lda in_bits
  and #BTN_U
  beq @nopole
  lda p_grab
  bne @nopole
  jsr set_sup_xy
  jsr pole_at
  bcc @nopole
  sta p_pole
  lda #ST_POLE
  sta p_st
  ldx p_pole
  lda lv_polec,x
  asl
  asl
  asl
  ora #4
  sta p_x+1
  lda #0
  sta p_x
  sta p_vx
  sta p_vx+1
  sta p_vy
  sta p_vy+1
  lda #EV_GRAB
  sta p_ev
  rts
@nopole:
  ; ---- horizontal speed ----
  lda pw_stk
  beq :+
  LDI16 pw_maxv, K_WALK_ST
  jmp @mv
: LDI16 pw_maxv, K_WALK      ; (AIR_RUN is the same 1.6)
@mv:
  ; acceleration
  lda p_st
  bne @aira
  lda in_dx
  beq @dec
  jsr dx_times_vx_neg       ; carry set if dx*vx < 0
  bcc @acc
  LDI16 pw_acc, K_SKID
  jmp @acc_ok
@acc:
  LDI16 pw_acc, K_ACC
  jmp @acc_ok
@dec:
  LDI16 pw_acc, K_DEC
  jmp @acc_ok
@aira:
  lda in_dx
  beq @drag
  LDI16 pw_acc, K_AIR_ACC
  jmp @acc_ok
@drag:
  LDI16 pw_acc, K_AIR_DRAG
@acc_ok:
  ; want = dx * maxV
  lda #0
  sta pw_want
  sta pw_want+1
  lda in_dx
  beq @w0
  MOV16 pw_want, pw_maxv
  lda in_dx
  bpl @w0
  NEG16 pw_want
@w0:
  ; skid dust: ground, dx, dx*vx < -0.6
  lda p_st
  bne @noskid
  lda in_dx
  beq @noskid
  jsr dxvx                  ; pw_tmp = dx*vx
  LDI16 pw_nx, K_SKIDV
  CMPS16 pw_tmp, pw_nx
  bpl @noskid
  lda #6
  sta p_skid
  jmp @skidok
@noskid:
  lda p_skid
  beq @skidok
  dec p_skid
@skidok:
  ; vx toward want by acc
  CMPS16 p_vx, pw_want
  bpl @notless
  ADD16 p_vx, pw_acc
  CMPS16 pw_want, p_vx
  bpl @vok
  MOV16 p_vx, pw_want
  jmp @vok
@notless:
  lda p_vx
  cmp pw_want
  bne @more
  lda p_vx+1
  cmp pw_want+1
  beq @vok
@more:
  sec
  lda p_vx
  sbc pw_acc
  sta p_vx
  lda p_vx+1
  sbc pw_acc+1
  sta p_vx+1
  CMPS16 p_vx, pw_want
  bpl @vok
  MOV16 p_vx, pw_want
@vok:
  ; a stand-still start moves a whole pixel on the first frame: ground, dx, 0 <= dx*vx < 1
  lda p_st
  bne @nostart
  lda in_dx
  beq @nostart
  jsr dxvx
  lda pw_tmp+1
  bne @nostart              ; (negative or >= 256)
  lda pw_stk
  beq :+
  LDI16 p_vx, K_WALK_ST
  jmp :++
: LDI16 p_vx, 256
: lda in_dx
  bpl @nostart
  NEG16 p_vx
@nostart:
  ; coyote time
  lda p_st
  bne :+
  lda #6
  sta p_coy
  jmp @coyok
: lda p_coy
  beq @coyok
  dec p_coy
@coyok:
  ; jump or drop through
  lda p_buf
  beq @nojump0
  lda p_coy
  bne @dojump
@nojump0:
  jmp @nojump
@dojump:
  lda in_bits
  and #BTN_D
  beq @jump
  lda p_st
  bne @jump
  lda pw_sup
  beq @jump
  cmp #TK_SOLID
  beq @jump
  lda pw_supcl
  bpl @jump                 ; standing on a cloud
  jsr set_sup_xy
  jsr ladder_below
  bcs @jump
  ; drop through the floor
  lda p_y+1
  sta p_drop
  lda #ST_AIR
  sta p_st
  lda #1
  sta p_hop
  LDI16 p_vy, K_DROP
  inc p_y+1
  lda #0
  sta p_buf
  sta p_coy
  lda p_ev
  ora #EV_DROP
  sta p_ev
  jmp @nojump
@jump:
  lda pw_stk
  beq :+
  LDI16 p_vy, -K_JUMP_ST
  jmp :++
: LDI16 p_vy, -K_JUMP
: lda #ST_AIR
  sta p_st
  lda #0
  sta p_buf
  sta p_coy
  sta p_airt
  lda pw_stk
  sta p_hop
  bne @jev
  lda in_dx
  beq @jev
  ; vx = dx * min(AIR_RUN, max(0, dx*vx))
  jsr dxvx
  lda pw_tmp+1
  bpl :+
  lda #0
  sta pw_tmp
  sta pw_tmp+1
: LDI16 pw_nx, K_WALK
  CMPS16 pw_tmp, pw_nx
  bmi :+
  MOV16 pw_tmp, pw_nx
: MOV16 p_vx, pw_tmp
  lda in_dx
  bpl @jev
  NEG16 p_vx
@jev:
  lda p_ev
  ora #EV_JUMP
  sta p_ev
@nojump:
  ; carry: conveyors and clouds
  lda #0
  sta pw_car
  sta pw_car+1
  sta pw_cary
  lda p_st
  bne @nocarry
  lda pw_sup
  beq @nocarry
  cmp #TK_CONVL
  bne :+
  LDI16 pw_car, -K_CONV
: lda pw_sup
  cmp #TK_CONVR
  bne :+
  LDI16 pw_car, K_CONV
: ldx pw_supcl
  bmi @nocarry
  lda cl_dxl,x
  sta pw_car
  lda cl_dxh,x
  sta pw_car+1
  lda cl_dy,x
  sta pw_cary
@nocarry:
  ; gravity
  lda p_st
  cmp #ST_AIR
  beq @grav
  lda #0
  sta p_spr
  jmp @nograv
@grav:
  inc p_airt
  bne :+
  dec p_airt                ; stays at 255
: lda p_spr
  bne @spad
  jmp @gnorm
@spad:
  ; off a jump pad: softer, and the same with A held or not
  lda p_vy+1
  bpl @sdown
  LDI16 pw_nx, K_APEX_UP
  CMPS16 pw_nx, p_vy        ; -230 < vy → apex
  bmi @sapex
  LDI16 pw_tmp, K_GS_UP
  jmp @sadd
@sdown:
  LDI16 pw_nx, K_APEX_DN
  CMPS16 p_vy, pw_nx
  bpl @sfall
@sapex:
  LDI16 pw_tmp, K_GS_APEX
  jmp @sadd
@sfall:
  LDI16 pw_tmp, K_GS_DOWN
@sadd:
  ADD16 p_vy, pw_tmp
  LDI16 pw_tmp, K_SPR_MAXF
  CMPS16 p_vy, pw_tmp
  bmi @sok
  MOV16 p_vy, pw_tmp
@sok:
  jmp @nograv
@gnorm:
  lda p_vy+1
  bpl @gdown
  lda in_bits
  and #BTN_A
  beq @gcut
  LDI16 pw_nx, K_APEX_UP
  CMPS16 pw_nx, p_vy        ; -230 < vy → apex
  bmi @gapex
  LDI16 pw_tmp, K_G_UP
  jmp @gadd
@gcut:
  LDI16 pw_tmp, K_G_CUT
  jmp @gadd
@gdown:
  lda in_bits
  and #BTN_A
  beq @gfall
  LDI16 pw_nx, K_APEX_DN
  CMPS16 p_vy, pw_nx
  bpl @gfall
@gapex:
  LDI16 pw_tmp, K_G_APEX
  jmp @gadd
@gfall:
  LDI16 pw_tmp, K_G_DOWN
@gadd:
  ADD16 p_vy, pw_tmp
  LDI16 pw_tmp, K_MAXFALL
  CMPS16 p_vy, pw_tmp
  bmi @nograv
  MOV16 p_vy, pw_tmp
@nograv:
  ; ---- x, with solid walls ----
  clc
  lda p_vx
  adc pw_car
  sta pw_tmp
  lda p_vx+1
  adc pw_car+1
  sta pw_tmp+1              ; mv
  clc
  lda p_x
  adc pw_tmp
  sta pw_nx
  lda p_x+1
  adc pw_tmp+1
  sta pw_nx+1
  lda pw_tmp+1
  bmi @mvneg
  ora pw_tmp
  beq @xdone
  lda pw_nx+1
  clc
  adc #4
  jsr hits_solid
  bcc @xdone
  lda pw_nx+1
  clc
  adc #4
  and #$f8
  sec
  sbc #4
  sec
  sbc #1
  sta pw_nx+1
  lda #$ff
  sta pw_nx
  lda #0
  sta p_vx
  sta p_vx+1
  jmp @xdone
@mvneg:
  lda pw_nx+1
  sec
  sbc #4
  jsr hits_solid
  bcc @xdone
  lda pw_nx+1
  sec
  sbc #4
  and #$f8
  clc
  adc #12
  sta pw_nx+1
  lda #0
  sta pw_nx
  sta p_vx
  sta p_vx+1
@xdone:
  MOV16 p_x, pw_nx
  ; ---- on the ground: ride along, or walk off the edge ----
  lda p_st
  bne @air
  lda p_y+1
  clc
  adc pw_cary
  sta p_y+1
  jsr sup_here
  bne @onfloor
  lda #ST_AIR
  sta p_st
  lda #1
  sta p_hop
  lda #0
  sta p_airt
  sta p_vy
  sta p_vy+1
  lda pw_cary
  bmi @onfloor
  sta p_vy+1
@onfloor:
  rts
  ; ---- in the air: y ----
@air:
  MOV16 pw_y0, p_y
  clc
  lda p_y
  adc p_vy
  sta pw_ny
  lda p_y+1
  adc p_vy+1
  sta pw_ny+1
  lda p_vy+1
  bpl @nohead
  ; head against a solid tile
  lda pw_ny+1
  sec
  sbc #13
  sta pw_row                ; hy (px)
  lda p_x+1
  sec
  sbc #3
  ldy pw_row
  jsr tile_at
  cmp #TK_SOLID
  beq @bonk
  lda p_x+1
  clc
  adc #3
  ldy pw_row
  jsr tile_at
  cmp #TK_SOLID
  bne @nohead
@bonk:
  lda pw_row
  and #$f8
  clc
  adc #8+13
  sta pw_ny+1
  lda #0
  sta pw_ny
  sta p_vy
  sta p_vy+1
@nohead:
  lda p_vy+1
  bmi @setny0
  ora p_vy
  bne @falling
@setny0:
  jmp @setny
@falling:
  ; falling: springs first
  lda p_x+1
  sta pw_px
  ldx lv_nspr
  beq @tiles
  dex
@spr:
  lda lv_spry,x
  sec
  sbc #6
  sta pw_row                ; sy
  ; y0 <= sy*256
  lda pw_y0+1
  cmp pw_row
  bcc @sy0ok
  bne @sprnext
  lda pw_y0
  bne @sprnext
@sy0ok:
  lda pw_ny+1               ; ny >= sy*256
  cmp pw_row
  bcc @sprnext
  lda pw_px                 ; px in [sx, sx+17)
  sec
  sbc lv_sprx,x
  bcc @sprnext
  cmp #17
  bcs @sprnext
  LDI16 p_vy, -K_SPRING
  lda #1
  sta p_hop
  sta p_spr
  lda #0
  sta p_airt
  lda #12
  sta spr_hit,x
  lda pw_row
  sta p_y+1
  lda #0
  sta p_y
  lda p_ev
  ora #EV_SPRING
  sta p_ev
  rts
@sprnext:
  dex
  bpl @spr
@tiles:
  ; every floor top crossed this frame: r = y0/8 + 1 ... while r*8 <= ny
  lda pw_y0+1
  lsr
  lsr
  lsr
  sta pw_row
@trow:
  inc pw_row
  lda pw_row
  cmp #32
  bcs @clouds
  asl
  asl
  asl
  cmp pw_ny+1
  beq :+
  bcs @clouds
: cmp p_drop
  beq @trow
  lda pw_px
  jsr @top
  bcs @land
  lda pw_px
  sec
  sbc #3
  jsr @top
  bcs @land
  lda pw_px
  clc
  adc #3
  jsr @top
  bcc @trow
@land:
  lda pw_row
  asl
  asl
  asl
  sta pw_ny+1
  lda #0
  sta pw_ny
  sta p_vy
  sta p_vy+1
  sta p_st
  lda #$ff
  sta p_drop
  lda p_airt
  cmp #11
  lda #EV_STEP
  bcc :+
  lda #EV_LAND
: ora p_ev
  sta p_ev
  jmp @dropclr
@clouds:
  ldx lv_ncl
  beq @dropclr
  dex
@cl:
  ; y0 <= c.y*256 and ny >= c.y*256 and over it
  lda pw_y0+1
  cmp cl_y,x
  bcc @c1
  bne @clnext
  lda pw_y0
  bne @clnext
@c1:
  lda pw_ny+1
  cmp cl_y,x
  bcc @clnext
  lda pw_px
  sta sup_x
  jsr cloud_over
  bcc @clnext
  lda cl_y,x
  sta pw_ny+1
  lda #0
  sta pw_ny
  sta p_vy
  sta p_vy+1
  sta p_st
  lda #$ff
  sta p_drop
  lda p_ev
  ora #EV_LAND
  sta p_ev
  jmp @dropclr
@clnext:
  dex
  bpl @cl
@dropclr:
  lda p_drop
  cmp #$ff
  beq @setny
  clc
  adc #10
  cmp pw_ny+1               ; ny > dropY + 10 → forget it
  bcs @setny
  lda #$ff
  sta p_drop
@setny:
  MOV16 p_y, pw_ny
  lda p_y+1
  cmp #241
  bcc :+
  lda p_ev
  ora #EV_PIT
  sta p_ev
: rts
@top:                       ; A = px → carry set if (px, row) holds her
  lsr
  lsr
  lsr
  sta lv_t0
  lda pw_row
  jsr tile_cr
  jmp is_top

; ---- on a ladder ----
st_ladder:
  jsr set_sup_xy
  lda p_ladc
  sta lv_t0
  jsr ladder_span           ; lv_t1 top, lv_t2 bottom
  lda #0
  sta p_vx
  sta p_vx+1
  sta p_vy
  sta p_vy+1
  lda in_dy
  beq @still
  bmi @upw
  ADD16 p_y, climb_k
  jmp @moved
@upw:
  sec
  lda p_y
  sbc #<K_CLIMB
  sta p_y
  lda p_y+1
  sbc #>K_CLIMB
  sta p_y+1
@moved:
  lda p_ev
  ora #EV_CLIMB
  sta p_ev
@still:
  jsr x_to_ladder
  ; y <= top → off at the top
  lda p_y+1
  cmp lv_t1
  bcc @attop
  bne @bot
  lda p_y
  bne @bot
@attop:
  lda lv_t1
  sta p_y+1
  lda #0
  sta p_y
  sta p_st
  sta p_buf
  rts
@bot:
  lda p_y+1
  cmp lv_t2
  bcc @hop
  lda lv_t2
  sta p_y+1
  lda #0
  sta p_y
  sta p_st
  rts
@hop:
  lda p_buf
  beq @done
  lda in_dx
  beq @done
  jsr hop_off
@done:
  rts
climb_k: .word K_CLIMB

hop_off:                    ; jump sideways off a ladder / pole
  lda #0
  sta p_buf
  lda #ST_AIR
  sta p_st
  lda #1
  sta p_hop
  LDI16 p_vy, -K_POLE_HOP
  LDI16 p_vx, K_WALK
  lda in_dx
  bpl :+
  NEG16 p_vx
: lda p_ev
  ora #EV_JUMP
  sta p_ev
  rts

; ---- on a pole ----
st_pole:
  ldx p_pole
  lda lv_polec,x
  asl
  asl
  asl
  ora #4
  sta p_x+1
  lda #0
  sta p_x
  sta p_vx
  sta p_vx+1
  sta p_vy
  sta p_vy+1
  lda lv_poler0,x           ; top = r0*8 + 12
  asl
  asl
  asl
  clc
  adc #12
  sta pw_row
  lda lv_poler1,x           ; bot = (r1+1)*8
  clc
  adc #1
  asl
  asl
  asl
  sta pw_px
  ; y += dy * CLIMB, clamped
  lda in_dy
  beq @clamp
  bmi @up
  ADD16 p_y, climb_k
  jmp @clamp
@up:
  sec
  lda p_y
  sbc #<K_CLIMB
  sta p_y
  lda p_y+1
  sbc #>K_CLIMB
  sta p_y+1
@clamp:
  lda p_y+1                 ; y < top → top
  cmp pw_row
  bcs :+
  lda pw_row
  sta p_y+1
  lda #0
  sta p_y
: lda p_y+1                 ; y > bot → bot
  cmp pw_px
  bcc @inr
  bne :+
  lda p_y
  beq @inr
: lda pw_px
  sta p_y+1
  lda #0
  sta p_y
@inr:
  ; climbing event when moving strictly between the ends
  lda in_dy
  beq @noev
  lda p_y+1
  cmp pw_row
  bcc @noev
  bne :+
  lda p_y
  beq @noev
: lda p_y+1
  cmp pw_px
  bcs @noev
  lda p_ev
  ora #EV_CLIMB
  sta p_ev
@noev:
  ; leave: jump pressed, or sideways without up/down
  lda p_buf
  bne @leave
  lda in_dx
  beq @stay
  lda in_bits
  and #BTN_U|BTN_D
  bne @stay
@leave:
  lda #0
  sta p_buf
  lda #ST_AIR
  sta p_st
  lda #1
  sta p_hop
  lda #14
  sta p_grab
  lda in_dx
  bne @side
  LDI16 p_vy, K_POLE_DROP
  lda #0
  sta p_vx
  sta p_vx+1
  rts
@side:
  jsr hop_off
  lda #0
  sta p_buf
  rts
@stay:
  ; down at the bottom with a floor under her: stand
  lda in_dy
  beq @r
  bmi @r
  lda p_y+1
  cmp pw_px
  bcc @r
  jsr sup_here
  beq @r
  lda #ST_GROUND
  sta p_st
@r:
  rts

; ---- helpers ----
set_sup_xy:
  lda p_x+1
  sta sup_x
  lda p_y
  sta sup_yl
  lda p_y+1
  sta sup_yh
  rts
sup_here:                   ; support under Pyon → A = kind (Z set if none)
  jsr set_sup_xy
  jsr support
  cmp #0
  rts
x_to_ladder:
  lda p_ladc
  asl
  asl
  asl
  ora #4
  sta p_x+1
  lda #0
  sta p_x
  rts
dxvx:                       ; pw_tmp = dx * vx
  MOV16 pw_tmp, p_vx
  lda in_dx
  bpl :+
  NEG16 pw_tmp
: rts
dx_times_vx_neg:            ; carry set if dx*vx < 0
  jsr dxvx
  lda pw_tmp+1
  asl
  rts
; hits_solid: A = px column to test; rows of her body at py-13, py-9, py-5, py-1 → carry set if any is solid
hits_solid:
  sta pw_tmp
  lda p_y+1
  sec
  sbc #13
  jsr @one
  bcs @r
  lda p_y+1
  sec
  sbc #9
  jsr @one
  bcs @r
  lda p_y+1
  sec
  sbc #5
  jsr @one
  bcs @r
  lda p_y+1
  sec
  sbc #1
@one:
  tay
  lda pw_tmp
  jsr tile_at
  cmp #TK_SOLID
  beq @y
  clc
  rts
@y:
  sec
@r:
  rts
