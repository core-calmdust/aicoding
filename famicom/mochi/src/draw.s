; PETTANTAN! (Famicom) — the sprites of a play frame: Pyon, the yokai, the tengu, items, clouds, mortars, effects.
; Pyon goes first; the rest start at a different actor every frame so that crowded lines flicker evenly.
.segment "WRAM"
dr_rot:   .res 1
dr_dir:   .res 1           ; +1 / -1 ($FF): the units' order this frame
dr_i:     .res 1
dr_n:     .res 1
dr_pyh:   .res 1           ; Pyon's height over her feet: 16, or 18 on the stage clear's hop

.segment "GAME"
py_meta_lo: .byte <ms_py_stand, <ms_py_blink, <ms_py_run0, <ms_py_run1, <ms_py_run2, <ms_py_run3, <ms_py_jump, <ms_py_fall, <ms_py_fan, <ms_py_ouch, <ms_py_cheer, <ms_py_climb0, <ms_py_climb1, <ms_py_banzai
py_meta_hi: .byte >ms_py_stand, >ms_py_blink, >ms_py_run0, >ms_py_run1, >ms_py_run2, >ms_py_run3, >ms_py_jump, >ms_py_fall, >ms_py_fan, >ms_py_ouch, >ms_py_cheer, >ms_py_climb0, >ms_py_climb1, >ms_py_banzai
tg_meta_lo: .byte <ms_tg_idle0, <ms_tg_idle1, <ms_tg_throw, <ms_tg_angry, <ms_tg_fly0, <ms_tg_fly1
tg_meta_hi: .byte >ms_tg_idle0, >ms_tg_idle1, >ms_tg_throw, >ms_tg_angry, >ms_tg_fly0, >ms_tg_fly1
it_meta_lo: .byte <ms_kaki, <ms_momo, <ms_taiyaki, <ms_sakura, <ms_carrot
it_meta_hi: .byte >ms_kaki, >ms_momo, >ms_taiyaki, >ms_sakura, >ms_carrot
pop_meta_lo: .byte <ms_pop0, <ms_pop1, <ms_pop2, <ms_pop3, <ms_pop4, <ms_pop5, <ms_pop6, <ms_pop7, <ms_pop8, <ms_pop9, <ms_pop10, <ms_pop11, <ms_pop12, <ms_pop13, <ms_pop14, <ms_pop15, <ms_pop16
pop_meta_hi: .byte >ms_pop0, >ms_pop1, >ms_pop2, >ms_pop3, >ms_pop4, >ms_pop5, >ms_pop6, >ms_pop7, >ms_pop8, >ms_pop9, >ms_pop10, >ms_pop11, >ms_pop12, >ms_pop13, >ms_pop14, >ms_pop15, >ms_pop16
; spin: the four flips a kicked thing tumbles through
spin_flip: .byte $00, $40, $C0, $80

.macro META name
  lda #<name
  sta ptr
  lda #>name
  sta ptr+1
.endmacro

; put: ms_x = A, ms_y = Y (unsigned px; y may be 0-255), then draw ptr
put_at:
  sta ms_x
  sty ms_y
  lda #0
  sta ms_y+1
  jmp draw_meta
; put_ys: ms_x = A, y = Y - t0 (signed above the top)
put_up:
  sta ms_x
  tya
  sec
  sbc t0
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  jmp draw_meta

; ---------------- Pyon ----------------
draw_pyon:
  lda #0
  sta ms_pri
  lda #$ff
  sta ms_pal
  lda #16
  sta dr_pyh
  lda p_inv
  beq :+
  lda g_frame
  and #2
  beq :+
  rts
: ldx #PYF_STAND
  lda g_mode
  cmp #M_DYING
  bne @nd
  lda p_y+1
  cmp #255
  bcc :+
  rts                       ; fallen off the bottom
: ldx #PYF_OUCH
  lda #0
  sta ms_flip
  lda g_t
  cmp #41
  bcs @far670
  jmp @set
@far670:
  lsr
  lsr
  and #3
  tay
  lda spin_flip,y
  sta ms_flip
  jmp @set2
@nd:
  cmp #M_CLEAR
  bne @play
  ldx #PYF_BANZAI           ; the stage clear: both arms up, hopping 2 px every other 16 frames (the arcade's banzai)
  lda g_t
  and #16
  beq @set
  lda #18
  sta dr_pyh
  jmp @set
@play:
  lda p_st
  cmp #ST_LAD
  bcc @nl
  ; climb: (y / 6) & 1 ≈ (y * 43 >> 8) & 1
  lda p_y+1
  ldy #43
  jsr mul8
  lda m_p+1
  and #1
  clc
  adc #PYF_CLIMB0
  tax
  jmp @set
@nl:
  lda p_fant
  beq :+
  ldx #PYF_FAN
  jmp @set
: lda p_st
  cmp #ST_AIR
  bne @gr
  ldx #PYF_JUMP
  lda p_vy+1
  bmi @set
  ldx #PYF_FALL
  jmp @set
@gr:                      ; running when |vx| > 0.2
  lda p_vx+1
  bpl :+
  lda p_vx
  eor #$ff
  clc
  adc #1
  jmp :++
: bne @run
  lda p_vx
: cmp #52
  bcc @idle
@run:
  lda g_frame
  lsr
  lsr
  lsr
  and #3
  clc
  adc #PYF_RUN0
  tax
  jmp @set
@idle:
  ; blink when frame % 200 > 192 (here: every 256 frames for 8)
  lda g_frame
  cmp #248
  bcc @set
  ldx #PYF_BLINK
@set:
  lda #0
  sta ms_flip
  lda p_face
  bpl @set2
  lda #$40
  sta ms_flip
@set2:
  txa
  clc
  adc #CHR_PY
  sta chr_bank+4
  lda py_meta_lo,x
  sta ptr
  lda py_meta_hi,x
  sta ptr+1
  lda p_x+1
  sec
  sbc #8
  sta ms_x
  lda p_y+1
  sec
  sbc dr_pyh
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  jsr draw_meta
  ; the fan on her back, flickering in its last two seconds, and the meter over her head
  lda pow
  ora pow+1
  bne :+
  rts
: lda g_mode
  cmp #M_PLAY
  beq :+
  rts
: lda p_st
  cmp #ST_LAD
  bcs @meter
  lda p_fant
  bne @meter
  lda pow+1
  bne :+
  lda pow
  cmp #120
  bcs :+
  lda g_frame
  and #4
  beq @meter
: META ms_fan_ico
  lda p_face
  bmi :+
  lda p_x+1
  sec
  sbc #11
  jmp :++
: lda p_x+1
  clc
  adc #3
: sta ms_x
  lda p_y+1
  sec
  sbc #15
  sta ms_y
  lda #0
  sta ms_y+1
  lda #0
  sta ms_flip
  jsr draw_meta
@meter:
  ; k = pow / pow_max: > 1/2 cyan, > 1/5 yellow, else red (blinking)
  lda pow+1
  sta m_a+1
  lda pow
  sta m_a
  lda pow_max+1
  lsr
  sta t0
  lda pow_max
  ror
  sta t1                  ; half
  ldy #3                  ; segments lit
  lda #PAL_CYAN
  sta ms_pal
  lda m_a+1
  cmp t0
  bcc :+
  bne @mdraw
  lda m_a
  cmp t1
  bcs @mdraw
: ldy #2
  lda #PAL_YEL
  sta ms_pal
  ; a fifth: pow_max / 5 (720 → 144, 1080 → 216)
  lda pow_max+1
  cmp #4
  bcc @f720
  lda #216
  bne :+
@f720:
  lda #144
: sta t1
  lda m_a+1
  bne @mdraw
  lda m_a
  cmp t1
  bcs @mdraw
  ldy #1
  lda #PAL_RED
  sta ms_pal
  lda g_frame
  and #4
  bne @mdraw
  lda #$ff
  sta ms_pal
  rts
@mdraw:
  lda meter_lo-1,y
  sta ptr
  lda meter_hi-1,y
  sta ptr+1
  lda #0
  sta ms_flip
  lda p_x+1
  sec
  sbc #4
  sta ms_x
  lda p_y+1
  sec
  sbc #28
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  jsr draw_meta
  lda #$ff
  sta ms_pal
  rts
meter_lo: .byte <ms_meter1, <ms_meter2, <ms_meter3
meter_hi: .byte >ms_meter1, >ms_meter2, >ms_meter3

; ---------------- one yokai (X) ----------------
draw_actor:
  lda e_st,x
  cmp #ES_WAIT
  bne :+
  rts
: lda e_xx,x
  beq :+
  ; a crow outside the screen: only its edge shows (x 248..255 when coming from the left)
  rts
: lda #0
  sta ms_flip
  sta ms_pri
  lda #$ff
  sta ms_pal
  lda e_dir,x
  bpl :+
  lda #$40
  sta ms_flip
: lda e_st,x
  cmp #ES_SPAWN
  bne :+
  lda e_t,x
  and #4
  bne :+
  rts                       ; appearing: blinks
: cmp #ES_STUN
  bne :+
  lda e_stun,x
  cmp #50
  bcs :+
  and #4
  beq :+
  jmp @stars                ; wearing off: blinks
: lda e_type,x
  cmp #A_ONI
  beq @far3180
  jmp @small
@far3180:
  ; the oni: 24 x 32
  lda e_st,x
  cmp #ES_CLIMB
  bne :+
  META ms_oni_b0
  lda e_t,x
  and #16
  beq @oni
  META ms_oni_b1
  jmp @oni
: cmp #ES_WALK
  beq @oside
  cmp #ES_FALL
  beq @oside
  META ms_oni0
  lda #0
  sta ms_flip
  jmp @oni
@oside:
  META ms_oni_s0
  lda e_t,x
  and #16
  beq @oni
  META ms_oni_s1
@oni:
  lda e_xh,x
  sec
  sbc #12
  sta ms_x
  lda e_yh,x
  sec
  sbc #32
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  jsr draw_meta
  lda e_st,x
  cmp #ES_STUN
  bne @r
  lda e_xh,x
  sec
  sbc #8
  sta t0
  lda e_yh,x
  sec
  sbc #38
  jmp @stars2
@r:
  rts
@small:
  cmp #A_DARUMA
  bne :+
  jmp draw_daruma
: ; wisp / tanuki on a ladder: their backs
  lda e_st,x
  cmp #ES_CLIMB
  bne @nc
  lda #0
  sta ms_flip
  lda e_type,x
  cmp #A_WISP
  bne :+
  META ms_wisp_b0
  lda e_t,x
  and #8
  bne @far3850
  jmp @pos
@far3850:
  META ms_wisp_b1
  jmp @pos
: META ms_tanuki_b0
  lda e_t,x
  and #8
  bne @far3910
  jmp @pos
@far3910:
  META ms_tanuki_b1
  jmp @pos
@nc:
  lda e_type,x
  cmp #A_WISP
  bne @nw
  lda e_st,x
  cmp #ES_WALK
  beq :+
  cmp #ES_FALL
  beq :+
  META ms_wisp0
  lda e_t,x
  and #16
  bne @far4060
  jmp @pos
@far4060:
  META ms_wisp1
  jmp @pos
: META ms_wisp_s0
  lda e_t,x
  and #16
  bne @far4120
  jmp @pos
@far4120:
  META ms_wisp_s1
  jmp @pos
@nw:
  cmp #A_TANUKI
  bne @nt
  lda e_st,x
  cmp #ES_ROLL
  beq @ball
  cmp #ES_FALL
  bne :+
  lda e_roll,x
  bne @ball
: lda e_st,x
  cmp #ES_CROUCH
  bne :+
  META ms_tanuki1
  jmp @pos
: META ms_tanuki_s0
  lda e_t,x
  and #8
  beq @pos
  META ms_tanuki_s1
  jmp @pos
@ball:
  META ms_tanuki_ball
  lda e_t,x
  lsr
  lsr
  and #3
  tay
  lda spin_flip,y
  sta ms_flip
  jmp @pos
@nt:
  cmp #A_CROW
  bne @nk
  META ms_crow0
  lda e_t,x
  and #8
  beq @pos
  META ms_crow1
  jmp @pos
@nk:                      ; kasa-obake
  META ms_kasa0
  lda e_st,x
  cmp #ES_HOP
  beq :+
  cmp #ES_FALL
  bne @pos
: META ms_kasa1
@pos:
  lda e_st,x
  cmp #ES_KICK
  bne :+
  lda e_t,x
  lsr
  lsr
  and #3
  tay
  lda spin_flip,y
  sta ms_flip
: lda e_st,x
  cmp #ES_STUN
  bne :+
  lda #0
  sta ms_flip
  lda e_t,x
  and #8
  beq :+
  lda #$40
  sta ms_flip
: lda e_xh,x
  sec
  sbc #8
  sta ms_x
  lda e_yh,x
  sec
  sbc #16
  sta t1
  ; a hitodama floats
  lda e_type,x
  cmp #A_WISP
  bne :+
  stx t2
  lda e_t,x
  jsr mod57
  tay
  lda wisp_bob,y
  ldx t2
  clc
  adc t1
  sta t1
: lda e_type,x
  cmp #A_TANUKI
  bne :+
  lda e_st,x
  cmp #ES_CROUCH
  bne :+
  inc t1
: lda t1
  sta ms_y
  lda #0
  sta ms_y+1
  lda e_yh,x
  cmp #16
  bcs :+
  lda #$ff
  sta ms_y+1
: jsr draw_meta
  lda e_st,x
  cmp #ES_STUN
  beq @stars
  rts
@stars:
  lda e_xh,x
  sec
  sbc #4
  sta t0
  lda e_yh,x
  sec
  sbc #22
@stars2:
  sta t1
  lda e_t,x
  and #8
  beq :+
  dec t1
: META ms_stars
  lda #0
  sta ms_flip
  lda t0
  sta ms_x
  lda t1
  sta ms_y
  lda #0
  sta ms_y+1
  jmp draw_meta

mod57:
: cmp #57
  bcc :+
  sbc #57
  jmp :-
: rts

draw_daruma:
  lda #0
  sta ms_flip
  lda e_st,x
  cmp #ES_LADD
  bne :+
  META ms_daruma_back
  jmp @pos
: cmp #ES_WOB
  bne @roll
  META ms_daruma0
  ; a little sway that dies down
  lda e_wt,x
  cmp #32
  bcs @pos
  lsr
  lsr
  and #3
  tay
  lda dar_sway,y
  jmp @posd
@roll:
  ; the turn's picture holds 4 frames whatever the speed (at full speed the angle stepped a picture a frame:
  ; face / side / back / side strobed into a mess — こあ「ほぼ絵として成立してない」); rolling left turns it back
  lda e_t,x
  lsr
  lsr
  ldy e_dir,x
  bpl :+
  eor #3
: and #3
  tay
  lda dar_frame_lo,y
  sta ptr
  lda dar_frame_hi,y
  sta ptr+1
  cpy #3
  bne :+
  lda #$40
  sta ms_flip
: lda e_st,x
  cmp #ES_KICK
  bne @pos
  lda e_t,x
  lsr
  lsr
  and #3
  tay
  lda spin_flip,y
  sta ms_flip
@pos:
  lda #0
@posd:
  clc
  adc e_xh,x
  sec
  sbc #8
  sta ms_x
  lda e_yh,x
  sec
  sbc #16
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  ; blown back (hot): flashes yellow
  lda e_hot,x
  beq :+
  lda g_frame
  and #8                    ; (a slow flash: every 2 frames on top of the turn was too busy)
  beq :+
  lda #PAL_YEL
  sta ms_pal
: jmp draw_meta
dar_sway: .byte 1, 0, $ff, 0
dar_frame_lo: .byte <ms_daruma0, <ms_daruma_side, <ms_daruma_back, <ms_daruma_side
dar_frame_hi: .byte >ms_daruma0, >ms_daruma_side, >ms_daruma_back, >ms_daruma_side

; ---------------- the stage's things ----------------
draw_tengu:
  lda tg_st
  cmp #TG_GONE
  bne :+
  rts
: lda #0
  sta ms_flip
  lda #$ff
  sta ms_pal
  lda perch_x
  sta t0                  ; x
  lda perch_y
  sec
  sbc #24
  sta t1                  ; y
  lda #0
  sta t2                  ; y hi
  lda g_frame
  lsr
  lsr
  lsr
  lsr
  and #1
  tax                     ; idle0 / idle1
  lda tg_st
  cmp #TG_WIND
  bne :+
  ldx #TGF_IDLE0
  lda tg_t
  cmp #24
  bcs :+
  ldx #TGF_THROW
: lda tg_st
  cmp #TG_ANGRY
  bne :+
  ldx #TGF_ANGRY
  lda g_frame
  and #2
  beq :+
  inc t0
  inc t0
: lda tg_st
  cmp #TG_FLY
  bne @face
  ; fly off: y -= t^2 * 0.03, x += t * 0.6
  lda g_frame
  lsr
  lsr
  and #1
  clc
  adc #TGF_FLY0
  tax
  lda tg_t
  tay
  jsr mul8
  lda m_p
  sta m_a
  lda m_p+1
  sta m_a+1
  lda #8
  jsr mulq                ; t^2 * 8 / 256 = t^2 * 0.031
  lda t1
  sec
  sbc m_q
  sta t1
  lda #0
  sbc m_q+1
  sta t2
  lda tg_t
  ldy #154
  jsr mul8
  lda t0
  clc
  adc m_p+1
  sta t0
  jmp @draw
@face:                    ; faces Pyon
  lda t0
  clc
  adc #12
  cmp p_x+1
  bcc @draw
  beq @draw
  lda #$40
  sta ms_flip
@draw:
  ; the bank holds this frame (the five fruits are in all six)
.ifdef SAME_TIMING          ; (check build: the old item * 6 sum's 13 bytes and 19 cycles, so a run compares 1:1)
  bit $00
  bit $00
  bit $00
  bit $00
  bit $00
  bit a:$00
.endif
  txa
  clc
  adc #CHR_R5
  sta chr_bank+5
  lda tg_meta_lo,x
  sta ptr
  lda tg_meta_hi,x
  sta ptr+1
  lda t0
  sta ms_x
  lda t1                    ; the 24-tall pictures sit 8 px down in their 32 (spritegfx): no empty sprite half
  sec                       ; under its feet on the perch's lines (the clouds' lines)
  sbc #8
  sta ms_y
  lda t2
  sbc #0
  sta ms_y+1
  jmp draw_meta

draw_items:
  lda #$ff
  sta ms_pal
  lda #0
  sta ms_flip
  ; the fruit (blinks in its last 2 s)
  lda item_on
  beq @fans
  lda item_t+1
  bne :+
  lda item_t
  cmp #120
  bcs :+
  and #8
  beq @fans
: ldx item_k
  lda it_meta_lo,x
  sta ptr
  lda it_meta_hi,x
  sta ptr+1
  lda item_x
  sec
  sbc #8
  ldy item_y
  sty t0
  ldy #16
  sty t1
  ldy t0
  sta ms_x
  tya
  sec
  sbc #16
  sta ms_y
  lda #0
  sta ms_y+1
  jsr draw_meta
@fans:
  ldx fan_n
  beq @moon
  dex
@f:
  lda fan_got,x
  bne @fn
  stx t5
  META ms_fan
  ; bob ±2 over 75 frames
  txa
  asl
  asl
  asl
  asl
  asl
  adc g_frame
  lsr
  lsr
  lsr
  lsr
  and #3
  tay
  lda fan_bob,y
  sta t6
  ldx t5
  lda fan_x,x
  sec
  sbc #8
  sta ms_x
  lda fan_y,x
  sec
  sbc #18
  clc
  adc t6
  sta ms_y
  lda #0
  sta ms_y+1
  jsr draw_meta
  ldx t5
@fn:
  dex
  bpl @f
@moon:
  lda moon_on
  beq @r
  META ms_moon
  lda perch_x
  clc
  adc #4
  sta ms_x
  lda perch_y
  sec
  sbc #16
  sta t0
  lda moon_t
  cmp #30
  bcs :+
  ; drops in from 30 px above
  lda t0
  sec
  sbc #30
  clc
  adc moon_t
  sta t0
  jmp :++
: lsr
  lsr
  lsr
  and #3
  tay
  lda fan_bob,y
  clc
  adc t0
  sta t0
: lda t0
  sta ms_y
  lda #0
  sta ms_y+1
  jsr draw_meta
@r:
  rts
fan_bob: .byte 0, 1, 0, $ff

draw_clouds:
  ldx lv_ncl
  bne :+
  rts
: dex
  lda #0
  sta ms_flip
  ; castle: lit brown, moon: white
  lda #PAL_YEL
  ldy stg_theme
  cpy #4
  bne :+
  lda #PAL_PINK
: sta ms_pal
@c:
  stx t5
  META ms_cloud
  lda cl_xh,x
  sta ms_x
  lda cl_y,x
  sec
  sbc #4                    ; the picture's top row is 4 px above the surface (sprites_extra.cloud)
  sta ms_y
  lda #0
  sta ms_y+1
  jsr draw_meta
  ldx t5
  dex
  bpl @c
  lda #$ff
  sta ms_pal
  rts

; the mallets (kine) over the mortars: h by the cycle
draw_mallets:
  ldx mal_n
  bne :+
  rts
: dex
  lda #$ff
  sta ms_pal
  lda #0
  sta ms_flip
@m:
  stx t5
  ldy mal_c,x               ; the kine's lift over its cycle (mal_htab: 4 + c * 0.55 up, held, struck down, rest)
  lda mal_htab,y
@h:
  sta t6
  ldx t5
  ; hy = y - 22 - h; the kine at (x + 2, hy), its handle above (x + 9 .. +14, hy - 26 .. hy)
  lda mal_y,x
  sec
  sbc #22
  sec
  sbc t6
  sta t7
  META ms_kine
  lda mal_x,x
  clc
  adc #4                    ; 16 wide (spritegfx), centred on the hit box
  sta ms_x
  lda t7
  sta ms_y
  lda #0
  sta ms_y+1
  jsr draw_meta
  ldx t5
  META ms_handle
  lda mal_x,x
  clc
  adc #9
  sta ms_x
  lda t7
  sec
  sbc #16
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  jsr draw_meta
  ldx t5
  META ms_handle
  lda mal_x,x
  clc
  adc #9
  sta ms_x
  lda t7
  sec
  sbc #28
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  jsr draw_meta
  ldx t5
  dex
  bmi :+
  jmp @m
: rts

draw_fx:
  lda #0
  sta ms_flip
  lda #$ff
  sta ms_pal
  ldx #NFX-1
@f:
  lda fx_t,x
  beq @n
  stx t5
  ; 3 frames over 18: t 18..13 → 0, 12..7 → 1, 6..1 → 2
  ldy #2
  cmp #7
  bcc :+
  ldy #1
  cmp #13
  bcc :+
  ldy #0
: lda fx_k,x
  cmp #FX_PUFF
  bne :+
  lda puff_lo,y
  sta ptr
  lda puff_hi,y
  sta ptr+1
  jmp :++
: lda burst_lo,y
  sta ptr
  lda burst_hi,y
  sta ptr+1
: lda fx_x,x
  sec
  sbc #8
  sta ms_x
  lda fx_y,x
  sec
  sbc #12
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  jsr draw_meta
  ldx t5
@n:
  dex
  bpl @f
  ; the wind off the fan
  lda wind_t
  beq @pops
  lda g_frame
  and #4
  lsr
  lsr
  tay
  lda wind_lo,y
  sta ptr
  lda wind_hi,y
  sta ptr+1
  lda #0
  sta ms_flip
  lda wind_dir
  bpl :+
  lda #$40
  sta ms_flip
  lda wind_x
  sec
  sbc #28
  jmp :++
: lda wind_x
  clc
  adc #6
: sta ms_x
  lda wind_y
  sec
  sbc #16
  sta ms_y
  lda #0
  sta ms_y+1
  jsr draw_meta
@pops:
  lda #0
  sta ms_flip
  ldx #NPOP-1
@p:
  lda pop_t,x
  beq @pn
  stx t5
  lda pop_pal,x
  sta ms_pal
  ldy pop_i,x
  lda pop_a,y
  sta t6
  lda pop_b,y
  sta t7
  ldy t6
  lda pop_meta_lo,y
  sta ptr
  lda pop_meta_hi,y
  sta ptr+1
  ldx t5
  lda pop_x,x
  sec
  sbc #8
  ldy t7
  bpl :+
  clc
  adc #4                  ; a single cell: centred
: sta ms_x
  lda pop_y,x
  sec
  sbc #16
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  jsr draw_meta
  ldy t7
  bmi :+
  lda pop_meta_lo,y
  sta ptr
  lda pop_meta_hi,y
  sta ptr+1
  lda ms_x
  clc
  adc #8
  sta ms_x
  jsr draw_meta
: ldx t5
@pn:
  dex
  bpl @p
  lda #$ff
  sta ms_pal
  rts
puff_lo: .byte <ms_puff0, <ms_puff1, <ms_puff2
puff_hi: .byte >ms_puff0, >ms_puff1, >ms_puff2
burst_lo: .byte <ms_burst0, <ms_burst1, <ms_burst2
burst_hi: .byte >ms_burst0, >ms_burst1, >ms_burst2
wind_lo: .byte <ms_wind0, <ms_wind1
wind_hi: .byte >ms_wind0, >ms_wind1

draw_onibi:
  lda ob_on
  bne :+
  rts
: lda ob_stun
  beq :+
  lda g_frame
  and #2
  beq :+
  rts
: META ms_onibi0
  lda g_frame
  and #8
  beq :+
  META ms_onibi1
: lda #0
  sta ms_flip
  lda #$ff
  sta ms_pal
  lda ob_xh
  sec
  sbc #8
  sta ms_x
  lda ob_yh
  sec
  sbc #8
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  lda ob_yh
  cmp #240
  bcc :+
  lda #$ff
  sta ms_y+1
: jmp draw_meta

; ---------------- the whole frame ----------------
NU = NA+5
dr_grp_lo: .lobytes draw_onibi-1, draw_tengu-1, draw_items-1, draw_mallets-1, draw_clouds-1
dr_grp_hi: .hibytes draw_onibi-1, draw_tengu-1, draw_items-1, draw_mallets-1, draw_clouds-1
dr_grp:                     ; X = NA.. : jump to that group (its rts returns to our caller)
  lda dr_grp_hi-NA,x
  pha
  lda dr_grp_lo-NA,x
  pha
  rts
draw_play:
  lda #23                   ; the HUD band: draw_meta puts sprites there behind the background (text_front's first pass)
  sta ms_hy
  jsr pn_oam0               ; oam_i: 0, or past the panel's mask slots
  lda #0
  sta ms_pri
  jsr draw_fx               ; score pops and effects in front of everyone, Pyon too (few: puffs are capped)
  jsr draw_pyon
  ; everything else as units (16 yokai, then onibi, tengu, items, mallets, clouds). On a crowded line the PPU drops
  ; whatever comes after the 8th sprite, so the order alternates (こあ 2026-12-12「実機でも見やすくなるようスプライトの
  ; ちらつかせ方を最適化」): forward on one frame, the same order backward on the next. A line of up to 16 sprites then
  ; loses each of them at most every other frame, a steady 30 Hz shimmer instead of irregular gaps; every second frame
  ; the start moves on by 8 units (coprime with NU, 21) so that lines of more than 16 share the loss too
  lda dr_rot
  clc
  adc #8
  cmp #NU
  bcc :+
  sbc #NU
: sta dr_rot
  sta dr_i
  lda #$FF                  ; 1 / $FF in turn
  ldx dr_dir
  bpl :+
  lda #1
: sta dr_dir
  bpl @go
@rev:
  ldx dr_rot                ; backward: from the unit before the start, down round to it
  dex
  bpl :+
  ldx #NU-1
: stx dr_i
@go:
  lda #NU
  sta dr_n
@a:
  ldx dr_i
  cpx #NA
  bcs @g
  lda e_type,x
  beq @n
  jsr draw_actor
  jmp @n
@g:
  jsr dr_grp
@n:
  lda dr_i
  clc
  adc dr_dir
  bpl :+
  lda #NU-1
: cmp #NU
  bcc :+
  lda #0
: sta dr_i
  dec dr_n
  bne @a
  jsr text_front
  lda #0
  sta ms_hy
  jmp oam_clear_rest

; text_front: the sprites over a banner box (READY!, STAGE CLEAR ...) or over the HUD go behind the background,
; so that letters are never hidden by a character (2026-12-11). A banner on the play field is a solid panel
; (hud.s pn_put, 2026-12-12): every pixel of it is opaque, so they vanish under it; the bonus stage's plain boxes
; and the HUD still let them show through their backdrop-coloured pixels
text_front:                 ; (the HUD band is done in draw_meta, ms_hy)
  lda box_on
  beq @r
  lda box_sp
  beq :+
  jmp pn_mask
:
  lda box_r0                ; box: y from r0 * 8 - 16 (8x16 sprites: a kine coming down into it) to (r0 + h) * 8,
  asl                       ; x from c0 * 8 - 7 to (c0 + w) * 8
  asl
  asl
  sec
  sbc #16
  sta t0
  lda box_r0
  clc
  adc box_h
  asl
  asl
  asl
  sta t1
  lda box_c0
  asl
  asl
  asl
  sec
  sbc #7
  bcs :+
  lda #0
: sta t2
  lda box_c0
  clc
  adc box_w
  asl
  asl
  asl
  sta t3
@pass:
  ldx #0
@l:
  cpx oam_i
  bcs @r
  lda oam,x
  cmp t0
  bcc @n
  cmp t1
  bcs @n
  lda oam+3,x
  cmp t2
  bcc @n
  cmp t3
  bcs @n
  lda oam+2,x
  ora #$20
  sta oam+2,x
@n:
  inx
  inx
  inx
  inx
  bne @l
@r:
  rts

; ---------------- the banner panel's masks ----------------
; A panel (hud.s pn_put) is black: the backdrop where that is black, so a sprite behind the background would still show
; through it. A sprite cell wholly inside the panel is taken off; one that crosses its edge gets a black mask sprite
; over the part inside, in one of the first NMASK OAM slots (before every other sprite, so it wins over them), with the
; background in front of it: the letters and rules show, the rest of the mask is black.
NMASK = 6
.segment "WRAM"
pm_x0:    .res 1
pm_x1:    .res 1
pm_y0:    .res 1
pm_y1:    .res 1
pm_n:     .res 1
pm_top:   .res 1
pm_r:     .res 1
.segment "FIXED"
pn_oam0:                    ; (draw_play) the first OAM slot for the frame's sprites
  lda box_on
  beq @z
  lda box_sp
  beq @z
  ldx #NMASK * 4 - 4
  lda #$FF
: sta oam,x                 ; (masks unused so far: off screen)
  dex
  dex
  dex
  dex
  bpl :-
  lda #NMASK * 4
  sta oam_i
  rts
@z:
  lda #0
  sta oam_i
  rts
pn_mask:                    ; (text_front, a panel up)
  lda box_c0                ; the panel: x from c0 * 8 to (c0 + w) * 8, y from r0 * 8 to (r0 + h) * 8
  asl
  asl
  asl
  sta pm_x0
  lda box_c0
  clc
  adc box_w
  asl
  asl
  asl
  sta pm_x1
  lda box_r0
  asl
  asl
  asl
  sta pm_y0
  lda box_r0
  clc
  adc box_h
  asl
  asl
  asl
  sta pm_y1
  lda #0
  sta pm_n
  ldx #NMASK * 4
  bne @l
@nn:
  jmp @n
@l:
  cpx oam_i
  bcc :+
  rts
: lda oam,x                 ; a cell: lines y + 1 .. y + 16
  cmp #239
  bcs @nn
  adc #1
  sta pm_top
  cmp pm_y1
  bcs @nn                    ; below it
  adc #15
  cmp pm_y0
  bcc @nn                    ; above it
  lda oam+3,x               ; columns x .. x + 7 (255 at most)
  cmp pm_x1
  bcs @nn
  adc #7
  bcc :+
  lda #255
: sta pm_r
  cmp pm_x0
  bcc @nn
  ; inside it altogether?
  lda pm_top
  cmp pm_y0
  bcc @edge
  adc #15 - 1               ; (carry set) top + 15
  cmp pm_y1
  bcs @edge
  lda oam+3,x
  cmp pm_x0
  bcc @edge
  lda pm_r
  cmp pm_x1
  bcs @edge
@off:
  lda #$FF
  sta oam,x
  bne @n
@edge:                      ; a mask over its part inside: x in [x0, x1 - 8], top in [y0, y1 - 16]
  ldy pm_n
  cpy #NMASK * 4
  bcs @off                  ; (no mask left: off)
  lda oam+3,x
  cmp pm_x0
  bcs :+
  lda pm_x0
: sta oam+3,y
  lda pm_x1
  sec
  sbc #8
  cmp oam+3,y
  bcs :+
  sta oam+3,y
: lda pm_top
  cmp pm_y0
  bcs :+
  lda pm_y0
: sta oam,y
  lda pm_y1
  sec
  sbc #16
  cmp oam,y
  bcs :+
  sta oam,y
: lda oam,y                 ; (OAM y is the line above)
  sec
  sbc #1
  sta oam,y
  lda #SPR_MASK
  sta oam+1,y
  lda #$20                  ; behind the background, palette 0 (colour 1 is black in all four)
  sta oam+2,y
  iny
  iny
  iny
  iny
  sty pm_n
@n:
  inx
  inx
  inx
  inx
  beq :+
  jmp @l
: rts
