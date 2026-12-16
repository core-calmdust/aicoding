; PETTANTAN! (Famicom) — the game: score, dango, fan, items, the tengu, the moon mochi, hazards; one play frame.
; A port of G.step() in bitbox/games/mochi/game.js.
POW_T    = 720          ; the fan lasts 12 s (EASY x 1.5)
GCD_T    = 22
CHAIN_T  = 70
NFX      = 8
NPOP     = 6
FX_PUFF  = 1
FX_BURST = 2
; score pop pictures (pairs of 8x16 cells from POP_CELLS in tools/sprites_extra.py)
POP_50   = 0
POP_100  = 1
POP_150  = 2
POP_200  = 3
POP_250  = 4
POP_300  = 5
POP_350  = 6
POP_400  = 7
POP_450  = 8
POP_500  = 9
POP_600  = 10
POP_800  = 11
POP_1000 = 12
POP_1600 = 13
POP_2000 = 14
POP_3200 = 15
POP_5000 = 16
POP_1UP  = 17
POP_FAN  = 18
PAL_PINK = 0            ; sprite palettes as pop colours (colour 3 of each)
PAL_RED  = 1
PAL_CYAN = 2
PAL_YEL  = 3
; tengu states
TG_IDLE  = 0
TG_WIND  = 1
TG_ANGRY = 2
TG_FLY   = 3
TG_GONE  = 4

.segment "WRAM"
g_stage:   .res 1
g_round:   .res 1
g_gm:      .res 1       ; 0 EASY, 1 NORMAL, 2 ARCADE
g_spdi:    .res 1       ; speed row: round 1-5 → 0-4, EASY 5
g_hurry:   .res 1
g_frame:   .res 2
g_m100:    .res 1       ; g_frame mod 100 (the bonus count-down), kept beside it: no division each frame
g_m11:     .res 1       ; g_frame mod 11 and (g_frame / 11) (the dango bob step, bg_anim)
g_q11:     .res 1
g_playt:   .res 2       ; frames since this life began (the yokai wander the first 6 s)
score_d:   .res 6       ; decimal digits, most significant first
nl_d:      .res 6       ; next extra life
lives:     .res 1
g_bonus:   .res 2       ; stage bonus (counts down by 100)
chain:     .res 1
chain_t:   .res 1
pow:       .res 2
pow_max:   .res 2
gcd:       .res 1
p_inv:     .res 1
p_fant:    .res 1
items_sh:  .res 1
item_on:   .res 1
item_t:    .res 2
item_k:    .res 1
fan_got:   .res 2
dg_left:   .res 1
dg_total:  .res 1
moon_on:   .res 1
moon_t:    .res 1
tg_st:     .res 1
tg_t:      .res 1
tg_next:   .res 2
mal_c:     .res 3       ; mortar cycle 0-95
mal_dn:    .res 3       ; drawn flat?
spr_sq:    .res 4       ; spring drawn squashed?
blink_ph:  .res 1       ; 0-239
blink_warn: .res 1
shake:     .res 1
wind_t:    .res 1       ; the gust picture
wind_x:    .res 1
wind_y:    .res 1
wind_dir:  .res 1
fx_k:      .res NFX
fx_t:      .res NFX
fx_x:      .res NFX
fx_y:      .res NFX
pop_t:     .res NPOP
pop_x:     .res NPOP
pop_y:     .res NPOP
pop_i:     .res NPOP
pop_pal:   .res NPOP
sc_pop:    .res 1       ; score_pop arguments
sc_pal:    .res 1
sc_x:      .res 1
sc_y:      .res 1
sc_sx:     .res 1       ; score_pop keeps the caller's X here
sc_add:    .res 2
sc_dig:    .res 6
hud_dirty: .res 1       ; bit 0 score, 1 lives, 2 bonus, 3 meter, 4 stage, 5 hi
cur_eat:   .res 1
ed_px:     .res 1       ; eat_dango: Pyon's x - 10, for the quick column test
ed_a:      .res 1       ; eat_dango: the next dango of each of Pyon's two columns
ed_b:      .res 1

HUD_SCORE = 1
HUD_LIVES = 2
HUD_BONUS = 4
HUD_METER = 8
HUD_STAGE = 16
HUD_HI    = 32

.segment "GAME"
pop_a:   .byte 0, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9, 10, 11, 12, 0, 13, 15
pop_b:   .byte $FF, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 14, 16
pop_ptl: .byte <50, <100, <150, <200, <250, <300, <350, <400, <450, <500, <600, <800, <1000, <1600, <2000, <3200, <5000, 0, 0
pop_pth: .byte >50, >100, >150, >200, >250, >300, >350, >400, >450, >500, >600, >800, >1000, >1600, >2000, >3200, >5000, 0, 0
item_pop: .byte POP_500, POP_800, POP_1000, POP_2000, POP_5000

; ---------------- score ----------------
; score_pop: add the points of pop sc_pop and show it at sc_x, sc_y in palette sc_pal
; X is kept: kick_off goes on with the actor in X (it used to come back with the pop slot, so a kick marked another
; actor and Pyon kept touching the same hot daruma: the contact loop never ended — the stage-3 freeze, こあ 2026-12-11)
score_pop:
  stx sc_sx
  ldy sc_pop
  lda pop_ptl,y
  sta sc_add
  lda pop_pth,y
  sta sc_add+1
  jsr score_add
  ; a free pop slot (or the oldest)
  ldx #0
  ldy #0
  lda #255
  sta t0
: lda pop_t,x
  beq @free
  cmp t0
  bcs :+
  sta t0
  txa
  tay
: inx
  cpx #NPOP
  bne :--
  tya
  tax
@free:
  lda #50
  sta pop_t,x
  lda sc_x
  sta pop_x,x
  lda sc_y
  sta pop_y,x
  lda sc_pop
  sta pop_i,x
  lda sc_pal
  sta pop_pal,x
  ldx sc_sx
  rts

; score_add: score += sc_add (binary, < 65536); extra lives at 20000, 50000, 90000, 140000, 190000 and no more
score_add:
  lda sc_add
  ora sc_add+1
  bne :+
  rts
: ; binary → 5 decimal digits in sc_dig+1..5
  lda #0
  sta sc_dig
  ldx #0
@dig:
  lda #0
  sta sc_dig+1,x
@sub:
  lda sc_add
  sec
  sbc dec_lo,x
  tay
  lda sc_add+1
  sbc dec_hi,x
  bcc @nd
  sta sc_add+1
  sty sc_add
  inc sc_dig+1,x
  jmp @sub
@nd:
  inx
  cpx #4
  bne @dig
  lda sc_add
  sta sc_dig+5
  ; add digit by digit
  ldx #5
  clc
@add:
  lda score_d,x
  adc sc_dig,x
  cmp #10
  bcc :+
  sbc #10
  sec
  sta score_d,x
  dex
  bpl @add
  jmp @cap
: sta score_d,x
  clc
  dex
  bpl @add
  jmp @ok
@cap:                    ; past 999999: hold
  ldx #5
  lda #9
: sta score_d,x
  dex
  bpl :-
@ok:
  lda hud_dirty
  ora #HUD_SCORE
  sta hud_dirty
  ; extra life?
  ldx #0
: lda score_d,x
  cmp nl_d,x
  bcc @nolife
  bne @life
  inx
  cpx #6
  bne :-
@life:
  inc lives
  lda hud_dirty
  ora #HUD_LIVES
  sta hud_dirty
  ; next: 20000 -> 50000 -> 90000 -> 140000 -> 190000, then none (five at most, こあ 2026-12-16「19万点で打ち止め」)
  lda nl_d
  beq :+
  lda nl_d+1
  cmp #9
  bne @p5
  lda #10                 ; past 190000: a hundred-thousands digit no score can reach
  sta nl_d
  bne @nx
: lda nl_d
  lda nl_d+1
  cmp #2
  bne :+
  lda #5
  bne @set
: cmp #5
  bne @p5
  lda #9
  bne @set
@p5:
  lda nl_d+1
  clc
  adc #5
  cmp #10
  bcc @set
  sbc #10
  inc nl_d
@set:
  sta nl_d+1
@nx:
  lda #SFX_ONEUP
  jsr sfx
  lda #POP_1UP
  sta sc_pop
  lda #PAL_YEL
  sta sc_pal
  lda p_x+1
  sta sc_x
  lda p_y+1
  sec
  sbc #28
  sta sc_y
  jmp score_pop
@nolife:
  rts
dec_lo: .byte <10000, <1000, <100, <10
dec_hi: .byte >10000, >1000, >100, >10

; ---------------- effects ----------------
; puff_at / burst_at / spark_at: A = x, Y = y (centre). Keep X.
spark_at:
burst_at:
  sta t0
  lda #FX_BURST
  bne fx_new
puff_at:                  ; one dust puff at a time: it shares Pyon's lines (2 sprites of the 8)
  sta t0
  stx t2
  lda #0
  sta t1
  ldx #NFX-1
@pc:
  lda fx_t,x
  beq @pn
  lda fx_k,x
  cmp #FX_PUFF
  bne @pn
  inc t1
@pn:
  dex
  bpl @pc
  ldx t2
  lda t1
  cmp #1
  bcc :+
  rts
: lda #FX_PUFF
fx_new:
  sta t1
  stx t2
  ldx #0
: lda fx_t,x
  beq @free
  inx
  cpx #NFX
  bne :-
  ldx t2
  rts
@free:
  lda t1
  sta fx_k,x
  lda #18
  sta fx_t,x
  lda t0
  sta fx_x,x
  tya
  sta fx_y,x
  ldx t2
  rts
fx_step:
  ldx #NFX-1
: lda fx_t,x
  beq :+
  dec fx_t,x
  lda fx_k,x
  cmp #FX_PUFF
  bne :+
  lda fx_t,x
  and #3
  bne :+
  dec fx_y,x
: dex
  bpl :--
  ldx #NPOP-1
: lda pop_t,x
  beq :+
  dec pop_t,x
  cmp #30
  bcc :+
  lda pop_t,x
  and #1
  bne :+
  dec pop_y,x
: dex
  bpl :--
  lda shake
  beq :+
  dec shake
: rts

; ---------------- canTake: x A, y Y (floor-top px), half width t5, height t6 → carry set if Pyon reaches it ----------------
; |wdx(P.x, x)| < rx && P.y - 13 < y && P.y > y - h; a thing on a floor is not taken from under the floor.
can_take:
  sta t3
  sty t4
  lda p_x+1
  sec
  sbc t3
  jsr abs8
  cmp t5
  bcs @no
  lda p_y+1
  sec
  sbc #13
  bcc :+
  cmp t4
  bcs @no
: lda t4
  sec
  sbc t6
  bcc :+
  cmp p_y+1
  bcs @no
: ; on a floor? (y on the grid and the tile there is a floor)
  lda t4
  and #7
  bne @yes
  lda t3
  ldy t4
  jsr tile_at
  cmp #TK_E
  beq @yes
  cmp #TK_LAD
  beq @yes
  cmp #TK_POLE
  beq @yes
  cmp #TK_SPIKE
  beq @yes
  lda t4
  clc
  adc #1
  cmp p_y+1
  bcc @no
@yes:
  sec
  rts
@no:
  clc
  rts

; ---------------- a new life / a new stage ----------------
; stage_fresh: the stage's counters (dango, items, bonus, fans) for a fresh visit
stage_fresh:
  ldx dg_n
  stx dg_left
  stx dg_total
  lda #0
  sta items_sh
  sta item_on
  sta g_hurry
  sta g_tmode
  sta g_tover
  sta moon_on
  sta fan_got
  sta fan_got+1
  ; bonus = stage bonus + (round - 1) * 1000
  lda stg_bonus
  sta g_bonus
  lda stg_bonus+1
  sta g_bonus+1
  ldx g_round
: dex
  beq :+
  clc
  lda g_bonus
  adc #<1000
  sta g_bonus
  lda g_bonus+1
  adc #>1000
  sta g_bonus+1
  jmp :-
: lda #HUD_BONUS|HUD_STAGE|HUD_SCORE|HUD_LIVES|HUD_HI|HUD_METER
  sta hud_dirty
  rts

; life_reset: Pyon at the start, the yokai home (resetActors)
life_reset:
  lda #0
  sta p_x
  sta p_y
  sta p_vx
  sta p_vx+1
  sta p_vy
  sta p_vy+1
  sta p_st
  sta p_coy
  sta p_buf
  sta p_hop
  sta p_spr
  sta p_airt
  sta p_skid
  sta p_grab
  sta p_ev
  sta chain
  sta chain_t
  sta pow
  sta pow+1
  sta gcd
  sta p_fant
  sta wind_t
  sta tg_st
  sta tg_t
  sta shake
  sta g_playt
  sta g_playt+1
  sta item_on
  lda #120
  sta tg_next
  lda #0
  sta tg_next+1
  lda start_x
  sta p_x+1
  lda start_y
  sta p_y+1
  lda #1
  sta p_face
  lda #$ff
  sta p_drop
  lda #100
  sta p_inv
  ldx #NFX-1
  lda #0
: sta fx_t,x
  dex
  bpl :-
  ldx #NPOP-1
: sta pop_t,x
  dex
  bpl :-
  ; the fan lasts POW_T frames (EASY x 1.5)
  lda #<POW_T
  sta pow_max
  lda #>POW_T
  sta pow_max+1
  lda g_gm
  bne :+
  lda #<(POW_T * 3 / 2)
  sta pow_max
  lda #>(POW_T * 3 / 2)
  sta pow_max+1
: lda #HUD_METER
  ora hud_dirty
  sta hud_dirty
  jmp act_reset

; ---------------- one play frame ----------------
; returns A = 0 normal, 1 Pyon got hit, 2 she touched the moon mochi
; GF_INC / GF_ZERO: g_frame with its remainders (g_m100, g_m11 + g_q11)
.segment "FIXED"          ; (the GAME bank is full)
gf_inc:
  inc g_frame
  bne gf_n1
  inc g_frame+1
gf_n1:
  inc g_m100
  lda g_m100
  cmp #100
  bcc gf_n2
  lda #0
  sta g_m100
gf_n2:
  inc g_m11
  lda g_m11
  cmp #11
  bcc gf_n3
  lda #0
  sta g_m11
  inc g_q11
gf_n3:
  rts
.segment "GAME"
.macro GF_INC
  jsr gf_inc
.endmacro
.macro GF_ZERO              ; A = 0
  sta g_frame
  sta g_frame+1
  sta g_m100
  sta g_m11
  sta g_q11
.endmacro
play_step:
  GF_INC
  inc g_playt
  bne :+
  inc g_playt+1
: jsr world_tick
  ; input
  lda pad
  sta in_bits
  lda pad_new
  sta in_new
  lda p_x+1
  sta p_ox
  jsr player_step
  jsr mark_near
  ; events
  lda p_ev
  and #EV_JUMP
  beq :+
  lda #SFX_JUMP
  jsr sfx
  lda p_x+1
  ldy p_y+1
  jsr puff_at
: lda p_ev
  and #EV_LAND
  beq :+
  lda #SFX_LAND
  jsr sfx
  lda p_x+1
  ldy p_y+1
  jsr puff_at
: lda p_ev
  and #EV_SPRING
  beq :+
  lda #SFX_SPRING
  jsr sfx
: lda p_ev
  and #EV_CLIMB
  beq :+
  lda g_frame
  jsr mod10
  bne :+
  lda #SFX_CLIMB
  jsr sfx
: lda p_inv
  beq :+
  dec p_inv
: lda p_skid
  cmp #5
  bne :+
  lda p_st
  bne :+
  lda #4
  ldy p_face
  bmi :++
  lda #<-4
: clc
  adc p_x+1
  ldy p_y+1
  jsr puff_at
: jsr take_fans
  jsr fan_power
  jsr eat_dango
  jsr item_step
  jsr tengu_step
  jsr moon_step
  bcc :+
  lda #2
  rts
: jsr bonus_tick
  bcc @intime
  lda #1                  ; TIME OVER: a miss
  rts
@intime:
  jsr act_step
  jsr fx_step
  ; hazards
  lda p_inv
  bne @safe
  lda p_dead
  bne @hit
  ; spikes
  lda p_y+1
  sec
  sbc #1
  tay
  lda p_x+1
  jsr tile_at
  cmp #TK_SPIKE
  beq @hit
  ; the mallets
  ldx mal_n
  beq @safe
  dex
@m:
  lda mal_c,x
  cmp #70
  bcc @mn
  cmp #84
  bcs @mn
  ; pb: x0 = P.x - 3, x1 = P.x + 3, y0 = P.y - 11, y1 = P.y - 1 against [m.x + 2, m.x + 22) x [m.y - 22, m.y)
  ; x: P.x + 3 > m.x + 2 and P.x - 3 < m.x + 22  <=>  0 <= P.x - m.x < 25 (one unsigned compare; the old two-step
  ; test lost the borrow of its first subtraction and hit Pyon anywhere left of a mortar on its floor)
  lda p_x+1
  sec
  sbc mal_x,x
  cmp #25
  bcs @mn
  lda p_y+1
  sec
  sbc #1
  sta t0
  lda mal_y,x
  sec
  sbc #22
  cmp t0
  bcs @mn
  lda p_y+1
  sec
  sbc #11
  cmp mal_y,x
  bcc @hit
@mn:
  dex
  bpl @m
@safe:
  lda #0
  rts
@hit:
  lda #1
  rts

; world_tick: clouds, glass floors, mortars, springs — things that move in every mode with the stage on screen
world_tick:
  jsr step_clouds
  inc blink_ph
  lda blink_ph
  cmp #240
  bcc :+
  lda #0
  sta blink_ph
: ldx #1
  ldy #0
  cmp #190
  bcc :+
  ldx #0
: cmp #150
  bcc :+
  cmp #190
  bcs :+
  ldy #1
: stx blink_on
  sty blink_warn
  ; mortars: cycle = (frame + phase * 4) % 96
  ldx mal_n
  beq @nm
  dex
: inc mal_c,x
  lda mal_c,x
  cmp #96
  bcc :+
  lda #0
  sta mal_c,x
: cmp #72
  bne :+
  lda #SFX_BONK
  jsr sfx
  lda #3
  sta shake
: dex
  bpl :---
@nm:
  rts

mod10:                    ; A = A mod 10 (Z set when 0)
: cmp #10
  bcc :+
  sbc #10
  jmp :-
: cmp #0
  rts

; ---------------- fans ----------------
take_fans:
  ldx fan_n
  beq @r
  dex
@f:
  lda fan_got,x
  bne @n
  lda #9
  sta t5
  lda #18
  sta t6
  stx t7
  lda fan_x,x
  ldy fan_y,x
  jsr can_take
  ldx t7
  bcc @n
  lda #1
  sta fan_got,x
  lda pow_max
  sta pow
  lda pow_max+1
  sta pow+1
  lda #0
  sta gcd
  lda #SFX_ONEUP
  jsr sfx
  lda fan_y,x
  sec
  sbc #8
  tay
  lda fan_x,x
  jsr burst_at
  lda #POP_FAN
  sta sc_pop
  lda #PAL_CYAN
  sta sc_pal
  lda fan_x,x
  sta sc_x
  lda fan_y,x
  sec
  sbc #20
  sta sc_y
  jsr score_pop
  ldx t7
@n:
  dex
  bpl @f
@r:
  rts

; the fan's time and the gust (B)
fan_power:
  lda pow
  ora pow+1
  bne @far7270
  jmp @nopow
@far7270:
  lda pow
  bne :+
  dec pow+1
: dec pow
  lda hud_dirty
  ora #HUD_METER
  sta hud_dirty
  lda pow+1
  bne @gust
  lda pow
  beq @out
  cmp #120
  bcs @gust
  ; tick every 30 frames in the last two seconds
: cmp #30
  bcc :+
  sbc #30
  jmp :-
: cmp #0
  bne @gust
  lda #SFX_TICK
  jsr sfx
  jmp @gust
@out:
  lda #SFX_BONK
  jsr sfx
  jmp @nopow
@gust:
  lda gcd
  bne @nopow
  lda in_new
  and #BTN_B
  beq @nopow
  lda gust_t
  bne @nopow
  lda p_st
  cmp #ST_LAD
  bcs @nopow
  lda #1
  sta gust_t
  lda p_x+1
  sta gust_x
  sta wind_x
  lda p_y+1
  sta gust_y
  sta wind_y
  lda p_face
  sta gust_dir
  sta wind_dir
  lda #GCD_T
  sta gcd
  lda #16
  sta p_fant
  lda #1
  sta wind_t
  lda #SFX_FAN
  jsr sfx
@nopow:
  lda gcd
  beq :+
  dec gcd
: lda p_fant
  beq :+
  dec p_fant
: lda gust_t
  beq :+
  inc gust_t
  lda gust_t
  cmp #17
  bcc :+
  lda #0
  sta gust_t
: lda wind_t
  beq :+
  inc wind_t
  lda wind_t
  cmp #30
  bcc :+
  lda #0
  sta wind_t
: rts

; ---------------- dango ----------------
eat_dango:
  ; a quick column test first (|P.x - (c * 8 + 4)| < 7, as can_take's: c * 8 - (P.x - 10) in 0..12, wrapping like
  ; abs8): only a dango in Pyon's columns pays for the full test (all of them every frame was ~3000 cycles)
  lda p_x+1
  sec
  sbc #10
  sta ed_px
  ; (only the dango of the two columns that can pass that test, each column's in index order and the two merged — the
  ; same dango in the same order as testing them all; こあ2 2026-12-14「2-4とかでちょっと処理落ち」)
  clc
  adc #7
  lsr
  lsr
  lsr
  tay                       ; column a: the first c with c * 8 - (P.x - 10) in 0..7
  lda dg_head,y
  sta ed_a
  iny
  tya
  and #31                   ; column b = a + 1 (round: 0 after 31, as the test wraps), if its c * 8 is still within 12
  tay
  asl
  asl
  asl
  sec
  sbc ed_px
  cmp #13
  lda #$FF
  bcs :+
  lda dg_head,y
: sta ed_b
@d:
  lda ed_a                  ; the lower index of the two lists' next ($FF: none left)
  cmp ed_b
  bcc @ta
  lda ed_b
  cmp #$FF
  beq @done
  tax
  lda dg_next,x
  sta ed_b
  jmp @col
@ta:
  tax
  lda dg_next,x
  sta ed_a
  jmp @col
@n:
  jmp @d
@done:
  lda chain_t
  beq :+
  dec chain_t
: rts
@col:
  lda dg_got,x
  bne @n
  lda #7
  sta t5
  lda #14
  sta t6
  stx t7
  lda dg_c,x
  asl
  asl
  asl
  ora #4
  sta t8
  lda dg_r,x
  asl
  asl
  asl
  tay
  lda t8
  jsr can_take
  ldx t7
  bcc @n
  jsr eat_one
  ldx t7
  jmp @n
eat_one:                  ; X = dango
  lda #1
  sta dg_got,x
  dec dg_left
  stx cur_eat
  ; chain: within 70 frames of the last one, up to 12
  lda chain_t
  beq @one
  lda chain
  cmp #12
  bcs @hold
  inc chain
  jmp @hold
@one:
  lda #1
  sta chain
@hold:
  lda #CHAIN_T
  sta chain_t
  lda chain
  sec
  sbc #1
  cmp #11
  bcc :+
  lda #11
: clc
  adc #SFX_DANGO0
  jsr sfx
  ; 50 x min(10, chain)
  lda chain
  cmp #10
  bcc :+
  lda #10
: sec
  sbc #1
  sta sc_pop              ; POP_50 .. POP_500 are 0..9
  lda #PAL_PINK
  ldy chain
  cpy #5
  bcc :+
  lda #PAL_YEL
: sta sc_pal
  ldx cur_eat
  lda dg_c,x
  asl
  asl
  asl
  ora #4
  sta sc_x
  lda dg_r,x
  asl
  asl
  asl
  sec
  sbc #16
  sta sc_y
  jsr score_pop
  ldx cur_eat
  lda dg_r,x
  asl
  asl
  asl
  sec
  sbc #7
  tay
  lda dg_c,x
  asl
  asl
  asl
  ora #4
  jsr spark_at
  ; the background: the two tiles go back to what was under the dango
  ldx cur_eat
  jmp bg_eat

; ---------------- the fruit ----------------
item_step:
  lda items_sh
  cmp #2
  bcs @live
  ; shown after a third and two thirds of the dango: taken >= floor(total * (shown + 1) / 3)
  lda dg_total
  sec
  sbc dg_left
  sta t0                  ; taken
  lda dg_total
  ldy items_sh
  beq :+
  asl                     ; x2
: tay                     ; / 3 by table (div16_8 every frame was ~600 cycles)
  lda div3_tab,y
  sta m_a
  lda t0
  cmp m_a
  bcc @live
  inc items_sh
  lda #1
  sta item_on
  lda #<600
  sta item_t
  lda #>600
  sta item_t+1
  lda g_stage
  cmp #4
  bcc :+
  lda #4
: sta item_k
  lda #SFX_DOOR
  jsr sfx
@live:
  lda item_on
  beq @r
  lda item_t
  bne :+
  dec item_t+1
: dec item_t
  lda item_t
  ora item_t+1
  bne :+
  lda #0
  sta item_on
  rts
: lda #12
  sta t5
  lda #16
  sta t6
  lda item_x
  ldy item_y
  jsr can_take
  bcc @r
  lda #0
  sta item_on
  ldy item_k
  lda item_pop,y
  sta sc_pop
  lda #PAL_YEL
  sta sc_pal
  lda item_x
  sta sc_x
  lda item_y
  sec
  sbc #20
  sta sc_y
  jsr score_pop
  lda #SFX_ITEM
  jsr sfx
  lda item_y
  sec
  sbc #8
  tay
  lda item_x
  jsr burst_at
@r:
  rts

; ---------------- Kurobane, the tengu ----------------
DAR_MAX = 2
tengu_step:
  inc tg_t
  lda dg_left
  bne @st
  lda tg_st
  cmp #TG_ANGRY
  bcs @st
  lda #TG_ANGRY
  sta tg_st
  lda #0
  sta tg_t
  lda #SFX_WARN
  jsr sfx
@st:
  lda tg_st
  cmp #TG_IDLE
  bne @nidle
  ; count down tg_next
  lda tg_next
  bne :+
  lda tg_next+1
  beq @wind
  dec tg_next+1
: dec tg_next
  lda tg_next
  ora tg_next+1
  beq @wind
  jmp @r
@wind:
  ; at most DAR_MAX darumas about: more of them on one floor than the 8-a-line sprites can show only flicker
  ; (the arcade lets them pile up); full, the tengu waits another second
  ldy #0
  ldx #NA-1
: lda e_type,x
  cmp #A_DARUMA
  bne :+
  iny
: dex
  bpl :--
  cpy #DAR_MAX
  bcc :+
  lda #60
  sta tg_next
  lda #0
  sta tg_next+1
  rts
: lda #TG_WIND
  sta tg_st
  lda #0
  sta tg_t
  rts
@nidle:
  cmp #TG_WIND
  bne @nwind
  lda tg_t
  cmp #24
  bne :+
  jsr dar_throw
: lda tg_t
  cmp #41
  bcc @r
  lda #TG_IDLE
  sta tg_st
  lda #0
  sta tg_t
  ; next = throw_base[spdi][hurry][stage] * (0.75 .. 1.25)
  lda g_spdi
  asl
  ora g_hurry
  sta t0
  asl
  asl
  adc t0                  ; (spdi*2+hurry) * 5
  adc g_stage
  asl
  tay
  lda throw_base,y
  sta m_a
  lda throw_base+1,y
  sta m_a+1
  ldy late_n              ; round 6+: a little more often (÷ (1 + n/42))
  beq :+
  lda late_slow,y
  jsr mulq
  sec
  lda m_a
  sbc m_q
  sta m_a
  lda m_a+1
  sbc m_q+1
  sta m_a+1
: jsr rand
  lsr
  clc
  adc #192
  jsr mulq
  lda m_q
  sta tg_next
  lda m_q+1
  sta tg_next+1
@r:
  rts
@nwind:
  cmp #TG_ANGRY
  bne @nang
  lda tg_t
  cmp #50
  bne :+
  lda #1
  sta moon_on
  lda #0
  sta moon_t
  lda #SFX_DOOR
  jsr sfx
: lda tg_t
  cmp #61
  bcc @r
  lda #TG_FLY
  sta tg_st
  lda #0
  sta tg_t
  rts
@nang:
  cmp #TG_FLY
  bne @r
  lda tg_t
  cmp #91
  bcc @r
  lda #TG_GONE
  sta tg_st
  rts

; the moon mochi: carry set when Pyon touches it
moon_step:
  lda moon_on
  beq @no
  lda moon_t
  cmp #255
  beq :+
  inc moon_t
: lda moon_t
  cmp #31
  bcc @no
  ; P.x + 4 > mx && P.x - 4 < mx + 16 && P.y - 13 < my + 16 && P.y > my  (mx = perch.x + 4, my = perch.y - 16)
  lda perch_x
  clc
  adc #4
  sta t0
  lda p_x+1
  clc
  adc #4
  sec
  sbc t0
  bcc @no
  beq @no
  cmp #24
  bcs @no
  lda perch_y
  sec
  sbc #16
  sta t0
  lda p_y+1
  cmp t0
  bcc @no
  beq @no
  sec
  sbc #13
  bcc @yes
  cmp perch_y
  bcs @no
@yes:
  sec
  rts
@no:
  clc
  rts

; (bonus_tick: flow.s, in FIXED)
