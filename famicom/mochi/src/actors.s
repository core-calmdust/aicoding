; PETTANTAN! (Famicom) — the yokai: hitodama, tanuki, oni, crow, kasa-obake and the tengu's daruma, one 60 Hz step.
; A port of stepEnemy / stepDaruma / stepEnemies in bitbox/games/mochi/game.js. Positions are 8.8 fixed point; the
; playfield is 256 px wide, so a signed 8-bit difference of two x is the shortest distance across the wrap (wdx).
NA = 16                 ; actor slots (enemies and daruma)
A_WISP   = 1
A_TANUKI = 2
A_ONI    = 3
A_CROW   = 4
A_DARUMA = 5
A_KASA   = 6
ES_WAIT  = 0
ES_SPAWN = 1
ES_WALK  = 2
ES_CLIMB = 3
ES_FALL  = 4
ES_STUN  = 5
ES_KICK  = 6
ES_FLY   = 7
ES_CROUCH = 8
ES_ROLL  = 9
ES_HOP   = 10
ES_AIR   = 11
ES_LADD  = 12
ES_WOB   = 13
TG_NONE  = 0            ; route target kinds
TG_X     = 1
TG_LAD   = 2
WOB_T    = 48
KICK_VY  = 819          ; 3.2
KICK_VX  = 358          ; 1.4
KICK_G   = 46           ; 0.18

.include "gen/tables.inc"
.segment "WRAM"
e_type:   .res NA
e_st:     .res NA
e_t:      .res NA
e_xl:     .res NA
e_xh:     .res NA
e_xx:     .res NA       ; crow only: the screen it is on (0 = this one; it flies in from outside)
e_yl:     .res NA
e_yh:     .res NA
e_vxl:    .res NA
e_vxh:    .res NA
e_vyl:    .res NA
e_vyh:    .res NA
e_dir:    .res NA       ; 1 or $FF
e_wl:     .res NA       ; wait (16 bit)
e_wh:     .res NA
e_stun:   .res NA
e_pre:    .res NA
e_tgk:    .res NA       ; TG_*
e_tgx:    .res NA
e_tgl:    .res NA       ; ladder index
e_tgd:    .res NA       ; dir chosen with the route (0 = none)
e_tgT:    .res NA
e_cool:   .res NA
e_lad:    .res NA       ; ladder being climbed ($FF none)
e_cdir:   .res NA
e_roll:   .res NA
e_hops:   .res NA
e_over:   .res NA
e_hot:    .res NA
e_back:   .res NA
e_spl:    .res NA       ; daruma speed 8.8
e_sph:    .res NA
e_run:    .res NA
e_runf:   .res NA
e_wt:     .res NA
e_llad:   .res NA       ; daruma: last ladder top it passed (column, y/8 packed)
e_rot:    .res NA       ; daruma roll angle (frames of the 4-frame turn, 8.8 hi in quarter turns)
e_rotl:   .res NA
e_swoop:  .res NA
e_hx:     .res NA
e_hy:     .res NA
e_phl:    .res NA       ; crow bob phase
e_phh:    .res NA
; speeds for this round (copied from spt_table): 8.8 words
spv:      .res SPT_ROW
dar_sp:   .res 2
kasa_rt:  .res 1
late_n:   .res 1        ; rounds past 5 (0-10; 0 in EASY): the gentle speed-up from round 6 (こあ 2026-12-16)
; route search scratch
rt_best:  .res 2
rt_py:    .res 1
rt_bd:    .res 1
rt_bl:    .res 1
rt_bx:    .res 1
rt_i:     .res 1
rt_d:     .res 1
; ladder floors: how far (px) each end's floor runs left / right of the ladder (255 = all the way round)
lad_tl:   .res MAXLAD
lad_tr:   .res MAXLAD
lad_bl:   .res MAXLAD
lad_br:   .res MAXLAD
; per-step scratch
wk_sp:    .res 2
wk_nl:    .res 1
wk_nh:    .res 1
wk_n:     .res 1
; gust (the fan's blast): t counts up while it is out, 0 = none
gust_t:   .res 1
gust_x:   .res 1
gust_y:   .res 1
gust_dir: .res 1
kick_n:   .res 1
kick_t:   .res 1
; the onibi of HURRY!
ob_on:    .res 1
ob_xl:    .res 1
ob_xh:    .res 1
ob_yl:    .res 1
ob_yh:    .res 1
ob_stun:  .res 1
ob_t:     .res 1
p_dead:   .res 1        ; set when something got Pyon this step
p_ox:     .res 1        ; Pyon's x before her step (jump-over scoring)

.segment "GAME"

; ---------------- small helpers (X = actor) ----------------
; wdx_px: A = px, → A = signed (px - e.x) shortest across the wrap. Keeps X, Y.
wdx_px:
  sec
  sbc e_xh,x
  rts
; abs8: A signed → A = |A| (−128 → 128)
abs8:
  bpl :+
  eor #$ff
  clc
  adc #1
: rts
; flip the walking direction
turn:
  lda e_dir,x
  eor #$fe              ; 1 <-> $FF
  sta e_dir,x
  rts
; sup_at: A = x px, feet at e.y → A = support kind (Z set when none). Keeps X.
sup_at:
  sta sup_x
  lda e_yl,x
  sta sup_yl
  lda e_yh,x
  sta sup_yh
  jmp support
; solid_ahead: A = signed offset from x → carry set when the tile at (x + off, y - 4) is solid. Keeps X.
solid_ahead:
  clc
  adc e_xh,x
  sta t4
  lda e_yh,x
  sec
  sbc #4
  tay
  lda t4
  jsr tile_at
  cmp #TK_SOLID
  beq :+
  clc
  rts
: sec
  rts
; dir_off: A = n → A = n or -n by e_dir. Keeps X.
dir_off:
  ldy e_dir,x
  bpl :+
  eor #$ff
  clc
  adc #1
: rts
; nx = x ± wk_sp by e_dir (into wk_nl/wk_nh)
calc_nx:
  lda e_dir,x
  bmi @l
  clc
  lda e_xl,x
  adc wk_sp
  sta wk_nl
  lda e_xh,x
  adc wk_sp+1
  sta wk_nh
  rts
@l:
  sec
  lda e_xl,x
  sbc wk_sp
  sta wk_nl
  lda e_xh,x
  sbc wk_sp+1
  sta wk_nh
  rts
; load a speed field: Y = SPT_* → wk_sp
get_sp:
  lda spv,y
  sta wk_sp
  lda spv+1,y
  sta wk_sp+1
  rts
; move y by the 8.8 velocity vy
add_vy:
  clc
  lda e_yl,x
  adc e_vyl,x
  sta e_yl,x
  lda e_yh,x
  adc e_vyh,x
  sta e_yh,x
  rts
add_vx:
  clc
  lda e_xl,x
  adc e_vxl,x
  sta e_xl,x
  lda e_xh,x
  adc e_vxh,x
  sta e_xh,x
  rts
; vy = min(cap, vy + A) (A = 8.8 fraction added, cap 4.0)
grav:
  clc
  adc e_vyl,x
  sta e_vyl,x
  lda e_vyh,x
  adc #0
  sta e_vyh,x
  bmi :+
  cmp #4
  bcc :+
  lda #4
  sta e_vyh,x
  lda #0
  sta e_vyl,x
: rts
; set e.vx = dir * wk_sp
vx_dir:
  lda e_dir,x
  bmi :+
  lda wk_sp
  sta e_vxl,x
  lda wk_sp+1
  sta e_vxh,x
  rts
: sec
  lda #0
  sbc wk_sp
  sta e_vxl,x
  lda #0
  sbc wk_sp+1
  sta e_vxh,x
  rts
; the dir toward Pyon (1 / $FF) in A
dir_to_p:
  lda p_x+1
  jsr wdx_px
  bmi :+
  lda #1
  rts
: lda #$ff
  rts

; ---------------- set up a life's worth of yokai ----------------
; act_reset: from the stage's spawn list (+ the round's extras, + ARCADE's kasa-obake). resetActors() in the arcade.
act_reset:
  ldx #NA-1
  lda #0
@clr:
  sta e_type,x
  dex
  bpl @clr
  lda #0
  sta gust_t
  sta kick_n
  sta kick_t
  sta ob_on
  sta p_dead
  ; speeds of this round / mode
  jsr act_speeds
  ; spawns (EASY: every other small yokai of each kind stays home)
  lda #0
  sta t6                ; slot
  sta t7                ; spawn index
  sta t8                ; easy: wisps seen
  sta t9                ; easy: tanuki seen
@sp:
  ldy t7
  cpy sp_n
  bcc :+
  jmp @extra
: lda g_gm
  bne @take
  lda sp_type,y
  cmp #A_WISP
  bne :+
  inc t8
  lda t8
  and #1
  bne @far2980
  jmp @skip
@far2980:
  bne @take
: cmp #A_TANUKI
  bne @take
  inc t9
  lda t9
  and #1
  bne @far3050
  jmp @skip
@far3050:
@take:
  ldx t6
  lda sp_type,y
  sta e_type,x
  lda sp_x,y
  sta e_xh,x
  sta e_hx,x
  lda sp_y,y
  sta e_yh,x
  sta e_hy,x
  lda sp_dir,y
  sta e_dir,x
  jsr act_clear_fields
  lda e_type,x
  cmp #A_CROW
  beq @wcrow
  cmp #A_ONI
  beq @woni
  lda #ES_WALK
  sta e_st,x
  jmp @nx
@wcrow:
  lda #ES_WAIT
  sta e_st,x
  lda #<240
  sta e_wl,x
  lda #>240
  sta e_wh,x
  jmp @nx
@woni:                  ; the oni come in after a while, one by one: (480 + i * 300) / haste
  lda #ES_WAIT
  sta e_st,x
  lda t6
  sta t0
  lda #0
  sta t1
  ; base = 480 + slot * 300
  lda #<480
  sta m_a
  lda #>480
  sta m_a+1
  ldy t6
  beq @wb
: clc
  lda m_a
  adc #<300
  sta m_a
  lda m_a+1
  adc #>300
  sta m_a+1
  dey
  bne :-
@wb:
  jsr haste_div
  ldx t6
  lda m_a
  sta e_wl,x
  lda m_a+1
  sta e_wh,x
@nx:
  inc t6
@skip:
  inc t7
  jmp @sp
@extra:
  ; ARCADE: the kasa-obake, one from the start of every stage, two from round 3
  lda g_gm
  cmp #2
  bne @rounds
  lda #0
  sta t7
@kasa:
  ldx t6
  lda #A_KASA
  sta e_type,x
  lda perch_x
  sta e_xh,x
  sta e_hx,x
  lda perch_y
  sta e_yh,x
  sta e_hy,x
  lda t7
  beq :+
  lda #1
  bne :++
: lda #$ff
: sta e_dir,x
  jsr act_clear_fields
  lda #ES_WAIT
  sta e_st,x
  lda #<360
  sta m_a
  lda #>360
  sta m_a+1
  lda t7
  beq :+
  lda #<960
  sta m_a
  lda #>960
  sta m_a+1
: jsr haste_div
  ldx t6
  lda m_a
  sta e_wl,x
  lda m_a+1
  sta e_wh,x
  inc t6
  inc t7
  lda g_round
  cmp #3
  bcc @rounds
  lda t7
  cmp #2
  bcc @kasa
@rounds:
  ; later rounds bring more: EXTRA = tanuki, oni, wisp, crow, tanuki (round 2 -> 1, round 3 -> 2 ...)
  lda #0
  sta t7
@ex:
  lda t7
  clc
  adc #1
  cmp g_round
  bcc :+
  rts
: lda t7
  cmp #5
  bcc :+
  rts
: ldx t6
  cpx #NA-4             ; keep room for the daruma
  bcc :+
  rts
: ldy t7
  lda extra_type,y
  sta e_type,x
  ; home: an oni door for the oni (the stage's first oni spawn), else the perch
  lda perch_x
  sta e_xh,x
  lda perch_y
  sta e_yh,x
  lda e_type,x
  cmp #A_ONI
  bne @hs
  ldy #0
: cpy sp_n
  beq @hs
  lda sp_type,y
  cmp #A_ONI
  beq :+
  iny
  bne :-
: lda sp_x,y
  sta e_xh,x
  lda sp_y,y
  sta e_yh,x
@hs:
  lda e_xh,x
  sta e_hx,x
  lda e_yh,x
  sta e_hy,x
  lda t7
  and #1
  beq :+
  lda #1
  bne :++
: lda #$ff
: sta e_dir,x
  jsr act_clear_fields
  lda #ES_WAIT
  sta e_st,x
  ; wait: oni 900 + k * 240, crow 420, others 300 + k * 200 — all / haste
  ldy t7
  lda e_type,x
  cmp #A_ONI
  bne :+
  lda #<900
  sta m_a
  lda #>900
  sta m_a+1
  lda #<240
  sta t2
  lda #>240
  sta t3
  jmp @wk
: cmp #A_CROW
  bne :+
  lda #<420
  sta m_a
  lda #>420
  sta m_a+1
  lda #0
  sta t2
  sta t3
  jmp @wk
: lda #<300
  sta m_a
  lda #>300
  sta m_a+1
  lda #<200
  sta t2
  lda #>200
  sta t3
@wk:
  cpy #0
  beq @wd
: clc
  lda m_a
  adc t2
  sta m_a
  lda m_a+1
  adc t3
  sta m_a+1
  dey
  bne :-
@wd:
  jsr haste_div
  ldx t6
  lda m_a
  sta e_wl,x
  lda m_a+1
  sta e_wh,x
  inc t6
  inc t7
  jmp @ex

extra_type: .byte A_TANUKI, A_ONI, A_WISP, A_CROW, A_TANUKI

act_clear_fields:
  lda #0
  sta e_xl,x
  sta e_yl,x
  sta e_xx,x
  sta e_t,x
  sta e_vxl,x
  sta e_vxh,x
  sta e_vyl,x
  sta e_vyh,x
  sta e_wl,x
  sta e_wh,x
  sta e_stun,x
  sta e_tgk,x
  sta e_tgT,x
  sta e_cool,x
  sta e_roll,x
  sta e_hops,x
  sta e_over,x
  sta e_hot,x
  sta e_back,x
  sta e_run,x
  sta e_runf,x
  sta e_wt,x
  sta e_rot,x
  sta e_rotl,x
  sta e_swoop,x
  sta e_phl,x
  sta e_phh,x
  lda #$ff
  sta e_lad,x
  sta e_llad,x
  sta e_pre,x
  rts

; haste_div: m_a = m_a / oniHaste (round, EASY)
haste_div:
  lda g_gm
  bne @n
  ; EASY: / 0.8 = x 1.25
  lda m_a+1
  lsr
  sta t1
  lda m_a
  ror
  lsr t1
  ror
  clc
  adc m_a
  sta m_a
  lda t1
  adc m_a+1
  sta m_a+1
  rts
@n:
  lda g_round
  sec
  sbc #1
  cmp #11
  bcc :+
  lda #11
: asl
  tay
  lda haste_inv,y
  sta m_b
  lda haste_inv+1,y
  sta m_b+1
  jsr umul16            ; m_p = m_a * m_b; take the top 16 bits
  lda m_p+2
  sta m_a
  lda m_p+3
  sta m_a+1
  rts

; act_speeds: copy this round's (and HURRY's) speeds; also the daruma's and the kasa-obake's rest
act_speeds:
  lda g_spdi
  asl
  ora g_hurry           ; row = spdi * 2 + hurry
  tay
  lda #0
  sta t0
  ; row * SPT_ROW (22): y * 22 = y*16 + y*4 + y*2
  tya
  asl
  sta t1                ; *2
  asl
  sta t2                ; *4
  asl
  asl                   ; *16
  clc
  adc t1
  adc t2
  tay
  ldx #0
: lda spt_table,y
  sta spv,x
  iny
  inx
  cpx #SPT_ROW
  bne :-
  ldy g_spdi
  lda kasa_rest,y
  sta kasa_rt
  ; daruma: dar_spd[spdi * 5 + stage]
  lda g_spdi
  asl
  asl
  adc g_spdi
  adc g_stage
  asl
  tay
  lda dar_spd,y
  sta dar_sp
  lda dar_spd+1,y
  sta dar_sp+1
  ; round 6+: every speed but the kasa-obake's (held at 1.4) and the daruma's × (1 + 6n/256)
  lda #0
  ldx g_gm
  beq @nl                 ; EASY
  lda g_round
  sec
  sbc #5
  bcs :+
  lda #0
: cmp #10
  bcc @nl
  lda #10
@nl:
  sta late_n
  beq @late_done
  asl
  adc late_n
  asl
  sta t3                  ; k = 6n
  ldx #0
@ls:
  cpx #SPT_KASA_BIG
  beq @lskip
  cpx #SPT_KASA_SMALL
  beq @lskip
  lda spv,x
  sta m_a
  lda spv+1,x
  sta m_a+1
  lda t3
  jsr mulq
  clc
  lda spv,x
  adc m_q
  sta spv,x
  lda spv+1,x
  adc m_q+1
  sta spv+1,x
@lskip:
  inx
  inx
  cpx #SPT_ROW
  bne @ls
  lda dar_sp
  sta m_a
  lda dar_sp+1
  sta m_a+1
  lda t3
  jsr mulq
  clc
  lda dar_sp
  adc m_q
  sta dar_sp
  lda dar_sp+1
  adc m_q+1
  sta dar_sp+1
@late_done:
  rts

; ---------------- route: where a chaser wants to go ----------------
; Pyon herself when on the same floor, else the nearest ladder (reachable along this floor, either way round the
; wrap) that leads toward her floor. Sets e_tgk / e_tgx / e_tgl / e_tgd.
route:
  lda p_y+1
  ldy p_st
  cpy #ST_AIR
  bne :+
  clc
  adc #8
: sta rt_py
  sec
  sbc e_yh,x
  jsr abs8
  cmp #6
  bcs @lad
  lda #TG_X
  sta e_tgk,x
  lda p_x+1
  sta e_tgx,x
  lda #0
  sta e_tgd,x
  rts
@lad:
  lda #$ff
  sta rt_bl             ; best ladder
  sta rt_best
  sta rt_best+1
  ldy #0
@each:
  cpy lv_nlad
  bcc :+
  jmp @done
: sty rt_i
  lda rt_py
  cmp e_yh,x
  bcs @down
  ; up: ladders whose bottom is this floor
  lda lv_ladb,y
  cmp e_yh,x
  bne @next
  lda lad_bl,y
  sta t2                ; left reach
  lda lad_br,y
  sta t3
  jmp @try
@down:
  lda lv_ladt,y
  cmp e_yh,x
  bne @next
  lda lad_tl,y
  sta t2
  lda lad_tr,y
  sta t3
@try:
  lda lv_ladc,y
  asl
  asl
  asl
  ora #4
  sta t4                ; cx
  ; going right: d = cx - ex, needs the floor to run left of the ladder by d - 4
  sec
  sbc e_xh,x
  sta rt_d
  cmp #241
  bcs @left
  sec
  sbc #4
  bcc :+
  cmp t2
  beq :+
  bcs @left
: lda #1
  jsr @cost
@left:
  ldy rt_i
  lda e_xh,x
  sec
  sbc t4
  sta rt_d
  cmp #241
  bcs @next
  sec
  sbc #4
  bcc :+
  cmp t3
  beq :+
  bcs @next
: lda #$ff
  jsr @cost
@next:
  ldy rt_i
  iny
  jmp @each
@cost:                  ; A = dir; cost = d + |wdx(cx, P.x)| * 0.35
  sta t5
  lda t4
  sec
  sbc p_x+1
  jsr abs8
  ldy #90
  jsr mul8              ; m_p = A * 90
  lda m_p+1
  clc
  adc rt_d
  sta t0
  lda #0
  adc #0
  sta t1
  lda t1
  cmp rt_best+1
  bcc @better
  bne @worse
  lda t0
  cmp rt_best
  bcs @worse
@better:
  lda t0
  sta rt_best
  lda t1
  sta rt_best+1
  lda rt_i
  sta rt_bl
  lda t5
  sta rt_bd
  lda t4
  sta rt_bx
@worse:
  rts
@done:
  lda rt_bl
  bmi @none
  sta e_tgl,x
  lda rt_bx
  sta e_tgx,x
  lda rt_bd
  sta e_tgd,x
  lda #TG_LAD
  sta e_tgk,x
  rts
@none:
  lda #TG_NONE
  sta e_tgk,x
  rts

; floor_reach: precompute lad_tl/tr/bl/br (call after load_stage_data)
floor_reach:
  ldx #0
@l:
  cpx lv_nlad
  bne :+
  rts
: lda lv_ladc,x
  asl
  asl
  asl
  ora #4
  sta t4
  lda lv_ladt,x
  sta t5
  jsr @reach
  lda t6
  sta lad_tl,x
  lda t7
  sta lad_tr,x
  lda lv_ladb,x
  sta t5
  jsr @reach
  lda t6
  sta lad_bl,x
  lda t7
  sta lad_br,x
  inx
  jmp @l
@reach:                 ; floor y t5 around px t4 → t6 left, t7 right (255 = round)
  lda #0
  sta t6
  sta t7
@r:
  lda t7
  clc
  adc #4
  cmp #252
  bcs @ring
  sta t8
  clc
  adc t4
  ldy t5
  jsr tile_at
  jsr is_top_any
  bcc @rl
  lda t8
  sta t7
  jmp @r
@rl:
  lda t6
  clc
  adc #4
  sta t8
  lda t4
  sec
  sbc t8
  ldy t5
  jsr tile_at
  jsr is_top_any
  bcc @ok
  lda t8
  sta t6
  jmp @rl
@ring:
  lda #255
  sta t6
  sta t7
@ok:
  rts
is_top_any:             ; A = kind → carry set when it is a floor (moon glass counts)
  cmp #TK_BLINK
  beq :+
  jmp is_top
: sec
  rts

; ---------------- the step ----------------
act_step:
  lda #0
  sta p_dead
  jsr gust_hits
  ldx #0
@l:
  lda e_type,x
  beq @n
  cmp #A_DARUMA
  bne :+
  jsr step_daruma
  jmp @n
: jsr step_enemy
@n:
  inx
  cpx #NA
  bne @l
  jsr step_onibi
  jsr hot_daruma
  jsr jump_over
  jsr contact
  rts

; is this actor out of play for hits (kicked / waiting / appearing)? carry set if so
out_of_play:
  lda e_st,x
  cmp #ES_KICK
  beq @y
  cmp #ES_WAIT
  beq @y
  cmp #ES_SPAWN
  beq @y
  clc
  rts
@y:
  sec
  rts

; stun: A = frames
stun:
  sta e_stun,x
  lda e_st,x
  cmp #ES_STUN
  beq :+
  sta e_pre,x
  lda #ES_STUN
  sta e_st,x
: lda #0
  sta e_t,x
  lda #SFX_STUN
  jmp sfx

; kick_off: knocked off the screen; 200 x 2^n chain
kick_off:
  lda kick_t
  beq @one
  lda kick_n
  cmp #5
  bcs @hold
  inc kick_n
  jmp @hold
@one:
  lda #1
  sta kick_n
@hold:
  lda #180
  sta kick_t
  ldy kick_n
  lda kick_pop-1,y
  sta sc_pop
  lda #PAL_CYAN
  cpy #3
  bcc :+
  lda #PAL_YEL
: sta sc_pal
  lda e_xh,x
  sta sc_x
  lda e_yh,x
  sec
  sbc #20
  sta sc_y
  jsr score_pop
  lda #ES_KICK
  sta e_st,x
  lda #0
  sta e_t,x
  sta e_hot,x
  lda #<(-KICK_VY)
  sta e_vyl,x
  lda #>(-KICK_VY)
  sta e_vyh,x
  lda e_xh,x
  sec
  sbc p_x+1
  bmi :+
  lda #<KICK_VX
  sta e_vxl,x
  lda #>KICK_VX
  sta e_vxh,x
  jmp :++
: lda #<(-KICK_VX)
  sta e_vxl,x
  lda #>(-KICK_VX)
  sta e_vxh,x
: lda #SFX_KICK
  jsr sfx
  lda e_yh,x
  sec
  sbc #8
  tay
  lda e_xh,x
  jmp burst_at
kick_pop: .byte POP_200, POP_400, POP_800, POP_1600, POP_3200

; ---------------- the gust ----------------
gust_hits:
  lda gust_t
  cmp #2
  bcs :+
  rts
: cmp #13
  bcc :+
  rts
: ldx #0
@l:
  lda e_type,x
  bne :+
  jmp @n
: lda e_st,x
  cmp #ES_KICK
  bne :+
  jmp @n
: cmp #ES_STUN
  bne :+
  jmp @n
: cmp #ES_WAIT
  bne :+
  jmp @n
: cmp #ES_SPAWN
  bne :+
  jmp @n
: lda e_xx,x
  beq :+
  jmp @n
:                         ; rx = wdx(e.x, gust.x)
  lda e_xh,x
  sec
  sbc gust_x
  ldy gust_dir
  bmi @gl
  cmp #<-3                ; dir > 0: -4 < rx < 52
  bcs @gy
  cmp #52
  bcc @gy
  jmp @n
@gl:
  cmp #5                  ; dir < 0: -52 < rx < 4
  bcc @gy
  cmp #<-51
  bcs @gy
  jmp @n
@gy:                    ; e.y > gust.y - 18 && e.y - top < gust.y + 2
  lda gust_y
  sec
  sbc #18
  cmp e_yh,x
  bcc :+
  jmp @n
: ldy #12
  lda e_type,x
  cmp #A_ONI
  bne :+
  ldy #30
: sty t0
  lda gust_y
  clc
  adc #2
  adc t0
  cmp e_yh,x
  beq @gno                  ; (strict: e.y - top < gust.y + 2; this used to be "beq :-", which looped forever
  bcs @ghit                 ;  back to the sty above when the two were equal: the stage-3 hang)
@gno:
  jmp @n
@ghit:
  ; hit
  lda e_type,x
  cmp #A_CROW
  bne :+
  jsr kick_off
  jmp @n
: lda e_st,x
  cmp #ES_FALL
  bne :+
  jmp @n
: lda e_type,x
  cmp #A_ONI
  bne @dar
  lda #170
  jsr stun
  lda e_yh,x
  sec
  sbc #28
  tay
  lda e_xh,x
  jsr spark_at
  jmp @n
@dar:
  cmp #A_DARUMA
  bne @small
  lda e_st,x
  cmp #ES_WOB
  bne :+
  lda #ES_ROLL
  sta e_st,x
: jsr turn
  ; spd *= 1.6 (x + x/2 + x/8 - x/32 ≈ 1.59), held under 4 px a frame
  lda e_sph,x
  sta t1
  lda e_spl,x
  sta t0
  lsr t1
  ror
  sta t2
  lda t1
  sta t3                  ; t3:t2 = x/2
  lsr t3
  ror t2
  lsr t3
  ror t2                  ; x/8
  lda e_sph,x
  sta t1
  lda e_spl,x
  lsr t1
  ror
  clc
  adc t2
  sta t2
  lda t1
  adc t3
  sta t3                  ; x/2 + x/8
  clc
  lda e_spl,x
  adc t2
  sta e_spl,x
  lda e_sph,x
  adc t3
  cmp #4
  bcc :+
  lda #4
: sta e_sph,x
  lda #1
  sta e_back,x
  sta e_hot,x
  lda e_yh,x
  sec
  sbc #8
  tay
  lda e_xh,x
  jsr spark_at
  jmp @n
@small:
  lda #200
  jsr stun
  lda e_yh,x
  sec
  sbc #12
  tay
  lda e_xh,x
  jsr spark_at
@n:
  inx
  cpx #NA
  beq :+
  jmp @l
: rts

; ---------------- one enemy ----------------
step_enemy:
  inc e_t,x
  lda kick_t
  beq :+
  dec kick_t
: lda e_st,x
  cmp #ES_KICK
  bne @nk
  jsr kicked_fly
  bcc :+
  lda #ES_WAIT
  sta e_st,x
  lda #<300
  sta e_wl,x
  lda #>300
  sta e_wh,x
  lda #0
  sta e_xx,x
: rts
@nk:
  cmp #ES_WAIT
  bne @nw
  jmp en_wait
@nw:
  cmp #ES_SPAWN
  bne @ns
  lda e_t,x
  cmp #61
  bcc :+
  lda #ES_WALK
  sta e_st,x
  jsr dir_to_p
  sta e_dir,x
: rts
@ns:
  cmp #ES_STUN
  bne @nst
  jsr stun_drop
  dec e_stun,x
  beq :+
  rts
: lda #ES_WALK
  ldy e_pre,x
  cpy #ES_CLIMB
  bne :+
  ldy e_lad,x
  bmi :+
  lda #ES_CLIMB
: sta e_st,x
  lda #$ff
  sta e_pre,x
  lda #0
  sta e_tgT,x
  lda e_type,x
  cmp #A_KASA
  bne :+
  lda e_xh,x
  jsr sup_at
  bne :+
  lda #ES_FALL
  sta e_st,x
  lda #0
  sta e_vyl,x
  sta e_vyh,x
  sta e_vxl,x
  sta e_vxh,x
: rts
@nst:
  lda e_type,x
  cmp #A_CROW
  bne :+
  jmp crow_step
: jsr en_speed           ; wk_sp = this one's walking speed
  lda e_st,x
  cmp #ES_CLIMB
  bne :+
  jmp en_climb
: cmp #ES_FALL
  beq @fall
  jsr walk_drop
  bcc :+
@fall:
  jmp en_fall
: lda e_type,x
  cmp #A_KASA
  bne :+
  jmp kasa_step
: cmp #A_TANUKI
  bne @walker
  jsr tanuki_step
  bcc @walker
  rts
@walker:
  lda e_cool,x
  beq :+
  dec e_cool,x
: lda e_type,x
  cmp #A_WISP
  beq @chase
  cmp #A_ONI
  beq @chase
  jmp en_walk
@chase:
  lda e_tgT,x
  beq @plan
  dec e_tgT,x
  jmp @go
@plan:
  ldy #60
  lda e_type,x
  cmp #A_ONI
  bne :+
  ldy #40
: tya
  sta e_tgT,x
  ; the first seconds of a life they only wander; a wisp wanders now and then
  lda g_playt+1
  cmp #>360
  bcc @wander
  bne @notw
  lda g_playt
  cmp #<360
  bcc @wander
@notw:
  lda e_type,x
  cmp #A_WISP
  bne @rt
  jsr rand
  cmp #141
  bcc @wander
@rt:
  jsr route
  lda e_tgk,x
  beq @go
  lda e_tgd,x
  bne @setd
  lda e_tgx,x
  jsr wdx_px
  bmi @dl
  lda #1
  bne @setd
@dl:
  lda #$ff
@setd:
  sta e_dir,x
  jmp @go
@wander:
  lda #TG_NONE
  sta e_tgk,x
@go:
  lda e_tgk,x
  cmp #TG_LAD
  bne @tx
  lda e_cool,x
  beq @far13010
  jmp @walk
@far13010:
  ; |wdx(cx, e.x)| <= sp + 0.5 (8.8)
  lda #0
  sec
  sbc e_xl,x
  sta t0
  lda e_tgx,x
  sbc e_xh,x
  sta t1
  bpl :+
  lda #0
  sec
  sbc t0
  sta t0
  lda #0
  sbc t1
  sta t1
: lda wk_sp
  clc
  adc #128
  sta t2
  lda wk_sp+1
  adc #0
  sta t3
  lda t3
  cmp t1
  bcc @walk
  bne @climb
  lda t2
  cmp t0
  bcc @walk
@climb:
  lda #ES_CLIMB
  sta e_st,x
  lda e_tgl,x
  sta e_lad,x
  tay
  lda e_tgx,x
  sta e_xh,x
  lda #0
  sta e_xl,x
  sta e_tgk,x
  sta e_tgT,x
  lda lv_ladb,y
  cmp e_yh,x
  bne :+
  lda #$ff
  sta e_cdir,x
  rts
: lda #1
  sta e_cdir,x
  inc e_yh,x
  rts
@tx:
  cmp #TG_X
  bne @walk
  lda e_tgx,x
  jsr wdx_px
  jsr abs8
  cmp #2
  bcs @walk
  lda #0
  sta e_tgT,x
@walk:
  jmp en_walk

; walking: turn at the end of a floor or at a wall
en_walk:
  jsr calc_nx
  lda #4
  jsr dir_off
  clc
  adc wk_nh
  jsr sup_at
  beq @turn
  lda #5
  jsr dir_off
  clc
  adc wk_nh
  sec
  sbc e_xh,x              ; solid_ahead takes an offset from x
  jsr solid_ahead
  bcs @turn
  lda wk_nl
  sta e_xl,x
  lda wk_nh
  sta e_xh,x
  rts
@turn:
  jsr turn
  lda e_tgT,x
  cmp #20
  bcc :+
  lda #20
  sta e_tgT,x
: rts

; wk_sp = the walker's speed (wisp / tanuki / oni / kasa use the tanuki's)
en_speed:
  ldy #SPT_WISP
  lda e_type,x
  cmp #A_WISP
  beq :+
  ldy #SPT_ONI
  cmp #A_ONI
  beq :+
  ldy #SPT_TANUKI
: jmp get_sp

en_climb:
  ldy #SPT_CL_WISP
  lda e_type,x
  cmp #A_WISP
  beq :+
  ldy #SPT_CL_ONI
  cmp #A_ONI
  beq :+
  ldy #SPT_CL_TANUKI
: jsr get_sp
  ldy e_lad,x
  lda e_cdir,x
  bmi @up
  clc
  lda e_yl,x
  adc wk_sp
  sta e_yl,x
  lda e_yh,x
  adc wk_sp+1
  sta e_yh,x
  cmp lv_ladb,y
  bcc @r
  lda lv_ladb,y
  jmp @end
@up:
  sec
  lda e_yl,x
  sbc wk_sp
  sta e_yl,x
  lda e_yh,x
  sbc wk_sp+1
  sta e_yh,x
  cmp lv_ladt,y
  beq :+
  bcs @r
: lda lv_ladt,y
@end:
  sta e_yh,x
  lda #0
  sta e_yl,x
  sta e_tgT,x
  lda #ES_WALK
  sta e_st,x
  lda #24
  sta e_cool,x
  lda #$ff
  sta e_lad,x
@r:
  rts

; falling: vy = min(4, vy + 0.3); land on a floor crossed this frame
en_fall:
  lda #77
  jsr grav
  jsr fall_land
  bcc :+
  lda #ES_WALK
  ldy e_roll,x
  beq @w
  lda #ES_ROLL
@w:
  sta e_st,x
  lda #0
  sta e_vyl,x
  sta e_vyh,x
: lda e_yh,x
  cmp #230
  bcc :+
  lda #216
  sta e_yh,x
  lda #0
  sta e_yl,x
  lda #ES_WALK
  sta e_st,x
: jmp add_vx

; fall_land: y += vy; if it crossed a row line r*8 with support there, land (carry set). Keeps X.
fall_land:
  lda e_yh,x
  sta t6                  ; y0
  jsr add_vy
  lda e_vyh,x
  bmi @no
  lda t6
  lsr
  lsr
  lsr
  sta t7                  ; floor(y0 / 8)
@r:
  inc t7
  lda t7
  asl
  asl
  asl
  bcs @no
  cmp e_yh,x              ; r * 8 <= y ?
  beq :+
  bcs @no
: sta sup_yh
  lda #0
  sta sup_yl
  lda e_xh,x
  sta sup_x
  jsr support
  beq @r
  lda t7
  asl
  asl
  asl
  sta e_yh,x
  lda #0
  sta e_yl,x
  sec
  rts
@no:
  clc
  rts

; kicked: fly off in an arc; carry set once it is below the screen
kicked_fly:
  lda #KICK_G
  clc
  adc e_vyl,x
  sta e_vyl,x
  bcc :+
  inc e_vyh,x
: jsr add_vx
  jsr add_vy
  lda e_yh,x
  cmp #240
  bcc :+
  cmp #250
  bcs :+
  sec
  rts
: clc
  rts

en_wait:
  lda e_wl,x
  bne :+
  dec e_wh,x
: dec e_wl,x
  lda e_wl,x
  ora e_wh,x
  beq :+
  rts
: lda e_type,x
  cmp #A_ONI
  bne @onefine
  ; one oni about at a time (こあ: several at once were too much): wait again while another is out
  ldy #NA-1
@oy:
  tya
  sta t0
  cpx t0
  beq @onx
  lda e_type,y
  cmp #A_ONI
  bne @onx
  lda e_st,y
  beq @onx                  ; (still waiting)
  lda #240
  sta e_wl,x
  rts
@onx:
  dey
  bpl @oy
@onefine:
  lda e_type,x
  cmp #A_CROW
  bne @ncrow
  lda #ES_FLY
  sta e_st,x
  lda #0
  sta e_t,x
  sta e_phl,x
  sta e_phh,x
  sta e_swoop,x
  sta e_xl,x
  sta e_yl,x
  jsr rand
  bmi @cl
  lda #1
  sta e_dir,x
  lda #<-12
  sta e_xh,x
  lda #$ff
  sta e_xx,x
  jmp @cy
@cl:
  lda #$ff
  sta e_dir,x
  lda #12
  sta e_xh,x
  lda #1
  sta e_xx,x
@cy:                      ; y = 40 + rnd * 70
  jsr rand
  ldy #70
  jsr mul8
  lda m_p+1
  clc
  adc #40
  sta e_yh,x
  rts
@ncrow:
  lda #ES_SPAWN
  sta e_st,x
  lda #0
  sta e_t,x
  sta e_xl,x
  sta e_yl,x
  lda e_type,x
  cmp #A_ONI
  bne :+
  lda e_hx,x
  sta e_xh,x
  lda e_hy,x
  sta e_yh,x
  lda #SFX_DOOR
  jmp sfx
: lda perch_x
  clc
  adc #12
  sta e_xh,x
  lda perch_y
  sta e_yh,x
  jsr rand
  bmi :+
  lda #1
  sta e_dir,x
  rts
: lda #$ff
  sta e_dir,x
  rts

; the crow: flies straight across, bobbing; swoops at Pyon below it
crow_step:
  lda e_st,x
  cmp #ES_FLY
  beq :+
  lda #ES_WAIT
  sta e_st,x
  lda #200
  sta e_wl,x
  lda #0
  sta e_wh,x
  rts
: ldy #SPT_CROW
  jsr get_sp
  jsr calc_nx
  lda wk_nl
  sta e_xl,x
  lda wk_nh
  ldy e_dir,x
  bmi @l
  cmp e_xh,x
  sta e_xh,x
  bcs @bob
  inc e_xx,x               ; wrapped past 255
  jmp @bob
@l:
  cmp e_xh,x
  sta e_xh,x
  bcc @bob
  beq @bob
  dec e_xx,x
@bob:
  ; y += 0.7 sin(t / 22)
  clc
  lda e_phl,x
  adc #<CROW_PH_STEP
  sta e_phl,x
  lda e_phh,x
  adc #>CROW_PH_STEP
  sta e_phh,x
  tay
  clc
  lda e_yl,x
  adc crow_dyl,y
  sta e_yl,x
  lda e_yh,x
  adc crow_dyh,y
  sta e_yh,x
  ; swoop: after a second, when Pyon is below and within 50 px
  lda e_swoop,x
  bne @sw
  lda e_t,x
  cmp #61
  bcc @out
  lda e_xx,x
  bne @out
  lda p_x+1
  jsr wdx_px
  jsr abs8
  cmp #50
  bcs @out
  lda p_y+1
  sec
  sbc #10
  bcc @out
  cmp e_yh,x
  bcc @out
  beq @out
  lda #1
  sta e_swoop,x
@sw:
  clc
  lda e_yl,x
  adc #154                ; 0.6
  sta e_yl,x
  bcc :+
  inc e_yh,x
: lda p_y+1
  clc
  adc #30
  bcs @out
  cmp e_yh,x
  bcs @out
  lda #0
  sta e_swoop,x
@out:
  ; off the screen at either side: wait and come again
  lda e_xx,x
  beq @r
  bmi @neg
  ; xx = 1: past the right edge by xh
  lda e_xh,x
  cmp #20
  bcc @r
  bcs @gone
@neg:
  lda e_xh,x
  cmp #<-20
  bcs @r
@gone:
  lda #ES_WAIT
  sta e_st,x
  jsr rand
  ldy #160
  jsr mul8
  lda m_p+1
  clc
  adc #200
  sta e_wl,x
  lda #0
  adc #0
  sta e_wh,x
  lda #0
  sta e_swoop,x
  sta e_xx,x
@r:
  rts

; the tanuki: crouches when Pyon is ahead on its floor, then rolls at her. carry set if it handled the frame.
tanuki_step:
  lda e_st,x
  cmp #ES_CROUCH
  bne @nc
  lda e_t,x
  cmp #23
  bcc :+
  lda #ES_ROLL
  sta e_st,x
  lda #0
  sta e_t,x
  lda #80
  sta e_roll,x
  lda #SFX_THROW
  jsr sfx
: sec
  rts
@nc:
  cmp #ES_ROLL
  bne @nr
  dec e_roll,x
  ldy #SPT_ROLL
  jsr get_sp
  jsr calc_nx
  lda wk_nl
  sta e_xl,x
  lda wk_nh
  sta e_xh,x
  lda #5
  jsr dir_off
  jsr solid_ahead
  bcc :+
  jsr turn
: lda e_xh,x
  jsr sup_at
  bne :+
  lda #ES_FALL
  sta e_st,x
  lda #0
  sta e_vyl,x
  sta e_vyh,x
  lda #<307              ; 1.2
  sta wk_sp
  lda #>307
  sta wk_sp+1
  jsr vx_dir
  sec
  rts
: lda e_roll,x
  bne :+
  lda #ES_WALK
  sta e_st,x
  lda #0
  sta e_t,x
: sec
  rts
@nr:                      ; walking: crouch?
  lda e_t,x
  cmp #51
  bcc @no
  lda p_st
  bne @no
  lda p_y+1
  sec
  sbc e_yh,x
  jsr abs8
  cmp #2
  bcs @no
  lda p_x+1
  jsr wdx_px
  sta t0
  jsr abs8
  cmp #80
  bcs @no
  lda t0
  eor e_dir,x
  bmi @no                 ; not the way it faces
  lda t0
  beq @no
  lda #ES_CROUCH
  sta e_st,x
  lda #0
  sta e_t,x
  sec
  rts
@no:
  clc
  rts

; the kasa-obake: stands, hops toward Pyon; every third hop is a big one — up a floor if she is above
kasa_step:
  lda e_st,x
  cmp #ES_HOP
  bne @stand
  lda #77
  jsr grav
  jsr add_vx
  lda e_vxh,x
  bmi :+
  lda #5
  bne :++
: lda #<-5
: jsr solid_ahead
  bcc :+
  lda #0
  sec
  sbc e_vxl,x
  sta e_vxl,x
  lda #0
  sbc e_vxh,x
  sta e_vxh,x
: jsr fall_land
  bcc :+
  lda #ES_WALK
  sta e_st,x
  lda #0
  sta e_vyl,x
  sta e_vyh,x
  sta e_t,x
  rts
: lda e_yh,x
  cmp #230
  bcc :+
  lda #216
  sta e_yh,x
  lda #0
  sta e_yl,x
  sta e_t,x
  lda #ES_WALK
  sta e_st,x
: rts
@stand:
  lda e_t,x
  cmp kasa_rt
  bcs :+
  rts
: inc e_hops,x
  jsr rand
  cmp #192
  bcs :+
  jsr dir_to_p
  sta e_dir,x
: lda #ES_HOP
  sta e_st,x
  lda #0
  sta e_t,x
  ; big = hops % 3 == 0
  lda e_hops,x
: cmp #3
  bcc :+
  sbc #3
  jmp :-
: sta t0
  ldy #SPT_KASA_SMALL
  lda t0
  bne :+
  ldy #SPT_KASA_BIG
: jsr get_sp
  jsr vx_dir
  ; vy: big & Pyon above → -6.4, big → -3.8, small → -2.4
  lda t0
  bne @small
  lda p_y+1
  clc
  adc #8
  cmp e_yh,x
  bcs @big
  lda #<(-1638)
  sta e_vyl,x
  lda #>(-1638)
  sta e_vyh,x
  rts
@big:
  lda #<(-973)
  sta e_vyl,x
  lda #>(-973)
  sta e_vyh,x
  rts
@small:
  lda #<(-614)
  sta e_vyl,x
  lda #>(-614)
  sta e_vyh,x
  rts

; ---------------- the daruma ----------------
step_daruma:
  inc e_t,x
  lda e_st,x
  cmp #ES_KICK
  bne @nk
  jsr kicked_fly
  bcc :+
  lda #0
  sta e_type,x
: rts
@nk:
  cmp #ES_STUN
  bne @ns
  dec e_stun,x
  bne :+
  lda #ES_ROLL
  sta e_st,x
: rts
@ns:
  cmp #ES_LADD
  bne @nl
  clc
  lda e_yl,x
  adc #<410               ; 1.6
  sta e_yl,x
  lda e_yh,x
  adc #>410
  sta e_yh,x
  ldy e_lad,x
  cmp lv_ladb,y
  bcc :+
  lda lv_ladb,y
  sta e_yh,x
  lda #0
  sta e_yl,x
  lda #ES_ROLL
  sta e_st,x
  jsr rand
  bmi @dl
  lda #1
  sta e_dir,x
  rts
@dl:
  lda #$ff
  sta e_dir,x
: rts
@nl:
  cmp #ES_AIR
  bne @na
  ; vy = min(4, vy + 0.25); x += dir * spd * 0.7
  lda #64
  jsr grav
  lda e_spl,x
  sta m_a
  lda e_sph,x
  sta m_a+1
  lda #179
  jsr mulq
  lda m_q
  sta wk_sp
  lda m_q+1
  sta wk_sp+1
  jsr calc_nx
  lda wk_nl
  sta e_xl,x
  lda wk_nh
  sta e_xh,x
  ; bounce once off a hard landing
  lda e_vyh,x
  sta t9
  lda e_vyl,x
  sta t10
  jsr fall_land
  bcc @air_off
  ; vy > 2.2 → bounce up 1.4
  lda t9
  cmp #2
  bcc @stop
  bne @bounce
  lda t10
  cmp #52
  bcc @stop
@bounce:
  lda #<(-358)
  sta e_vyl,x
  lda #>(-358)
  sta e_vyh,x
  lda #SFX_BONK
  jmp sfx
@stop:
  lda #0
  sta e_vyl,x
  sta e_vyh,x
  lda #ES_ROLL
  sta e_st,x
  rts
@air_off:
  lda e_yh,x
  cmp #236
  bcc :+
  lda #0
  sta e_type,x
: jmp dar_spin
@na:
  cmp #ES_WOB
  bne @roll
  inc e_wt,x
  lda e_wt,x
  cmp #WOB_T
  bcc :+
  lda #ES_ROLL
  sta e_st,x
  lda #0
  sta e_run,x
  jsr rand
  cmp #154
  bcs :+
  jsr dir_to_p
  sta e_dir,x
: rts
@roll:
  inc e_run,x
  lda e_hot,x
  bne @move
  lda e_runf,x
  bne :+
  jsr dar_runfor
: lda e_run,x
  cmp e_runf,x
  bcc @move
  beq @move
  lda e_xh,x
  jsr sup_at
  beq @move
  jsr dar_ladder_below
  bcs @move
  lda #ES_WOB
  sta e_st,x
  lda #0
  sta e_wt,x
  sta e_rot,x
  sta e_rotl,x
  jsr dar_runfor
  lda #SFX_LAND
  jmp sfx
@move:
  lda e_spl,x
  sta wk_sp
  lda e_sph,x
  sta wk_sp+1
  jsr calc_nx
  ; off the bottom floor at a screen edge: gone in a puff
  lda e_yh,x
  cmp #216
  bcc @keep
  lda wk_nh
  ldy e_dir,x
  bmi :+
  cmp e_xh,x
  bcs @keep
  bcc @puff
: cmp e_xh,x
  bcc @keep
  beq @keep
@puff:
  lda #0
  sta e_type,x
  lda e_yh,x
  sec
  sbc #8
  tay
  lda e_xh,x
  jmp puff_at
@keep:
  lda wk_nl
  sta e_xl,x
  lda wk_nh
  sta e_xh,x
  jsr dar_spin
  lda #6
  jsr dir_off
  jsr solid_ahead
  bcc :+
  jsr turn
: ; down a ladder now and then (not when blown back)
  lda e_back,x
  bne @sup
  jsr dar_ladder_below
  bcc @sup
  lda lv_t0
  asl
  asl
  asl
  ora #4
  sec
  sbc e_xh,x
  jsr abs8
  cmp e_sph,x            ; |x - cx| < spd (whole px)
  beq :+
  bcs @sup
: lda e_yh,x
  lsr
  lsr
  lsr
  asl
  asl
  asl
  asl
  asl                     ; (y / 8) << 5 | column
  ora lv_t0
  cmp e_llad,x
  beq @sup
  sta e_llad,x
  jsr rand
  cmp #56
  bcs @sup
  ; find the ladder under this top
  ldy #0
: cpy lv_nlad
  beq @sup
  lda lv_ladc,y
  cmp lv_t0
  bne @nx
  lda lv_ladt,y
  cmp e_yh,x
  beq @go
@nx:
  iny
  bne :-
@go:
  tya
  sta e_lad,x
  lda lv_t0
  asl
  asl
  asl
  ora #4
  sta e_xh,x
  lda #0
  sta e_xl,x
  inc e_yh,x
  lda #ES_LADD
  sta e_st,x
  rts
@sup:
  lda e_xh,x
  jsr sup_at
  bne :+
  lda #ES_AIR
  sta e_st,x
  lda #0
  sta e_vyl,x
  sta e_vyh,x
  sta e_back,x
: rts

dar_runfor:               ; 70 + rnd * 50
  jsr rand
  ldy #50
  jsr mul8
  lda m_p+1
  clc
  adc #70
  sta e_runf,x
  rts
dar_ladder_below:         ; carry set when the daruma is on a ladder top; lv_t0 = column
  lda e_xh,x
  sta sup_x
  lda e_yl,x
  sta sup_yl
  lda e_yh,x
  sta sup_yh
  jmp ladder_below
dar_spin:                 ; rot += spd * 0.18 (4 frames a turn of the picture)
  lda e_spl,x
  sta m_a
  lda e_sph,x
  sta m_a+1
  lda #46
  jsr mulq
  clc
  lda e_rotl,x
  adc m_q
  sta e_rotl,x
  lda e_rot,x
  adc m_q+1
  sta e_rot,x
  rts

; a daruma from the tengu: thrown to one side of the perch
dar_throw:
  ldx #0
: lda e_type,x
  beq @slot
  inx
  cpx #NA
  bne :-
  rts
@slot:
  lda #A_DARUMA
  sta e_type,x
  jsr act_clear_fields
  jsr rand
  bmi @l
  lda #1
  sta e_dir,x
  lda #18
  bne @x
@l:
  lda #$ff
  sta e_dir,x
  lda #6
@x:
  clc
  adc perch_x
  sta e_xh,x
  lda perch_y
  sta e_yh,x
  lda #<(-410)
  sta e_vyl,x
  lda #>(-410)
  sta e_vyh,x
  lda #ES_AIR
  sta e_st,x
  lda dar_sp
  sta e_spl,x
  lda dar_sp+1
  sta e_sph,x
  lda #SFX_THROW
  jmp sfx

; ---------------- onibi (HURRY!) ----------------
onibi_start:
  lda #1
  sta ob_on
  lda #128
  sta ob_xh
  lda #0
  sta ob_xl
  sta ob_yl
  sta ob_stun
  sta ob_t
  lda #<-10
  sta ob_yh
  rts
; it drifts straight at Pyon at 0.42 spd: v = sp * (dx, dy) / |(dx, dy)| with |v| ≈ max + 3/8 min
step_onibi:
  lda ob_on
  bne :+
  rts
: inc ob_t
  lda ob_stun
  beq :+
  dec ob_stun
  rts                     ; stunned: holds still (the arcade steps forward and back)
: lda p_x+1
  sec
  sbc ob_xh
  sta t0                  ; dx (signed)
  lda p_y+1
  sec
  sbc #8
  sec
  sbc ob_yh
  sta t1                  ; dy (signed, |dy| < 128 near enough)
  lda t0
  jsr abs8
  sta t2
  lda t1
  jsr abs8
  sta t3
  ; len = max + min * 3/8
  lda t2
  cmp t3
  bcs :+
  ldy t3
  sty t4
  sta t5
  jmp :++
: sta t4
  lda t3
  sta t5
: lda t5
  lsr
  sta t6
  lsr
  lsr
  clc
  adc t6                  ; min * (1/2 + 1/8) is a little big; use min/4 + min/8
  lsr
  sta t6
  lda t5
  lsr
  lsr
  sta t7
  lda t5
  lsr
  lsr
  lsr
  clc
  adc t7
  clc
  adc t4
  bcc :+
  lda #255
: bne :+
  rts
: sta t8                  ; len
  ; vx = sp * |dx| / len  (8.8): (sp * |dx|) / len
  lda t2
  jsr @comp
  lda t0
  bpl :+
  NEG16 m_q
: clc
  lda ob_xl
  adc m_q
  sta ob_xl
  lda ob_xh
  adc m_q+1
  sta ob_xh
  lda t3
  jsr @comp
  lda t1
  bpl :+
  NEG16 m_q
: clc
  lda ob_yl
  adc m_q
  sta ob_yl
  lda ob_yh
  adc m_q+1
  sta ob_yh
  rts
@comp:                    ; m_q = onibi_sp * A / t8
  ldy spv+SPT_ONIBI
  jsr mul8                ; m_p = A * sp_lo
  lda m_p
  sta m_a
  lda m_p+1
  sta m_a+1
  lda t8
  jsr div16_8             ; m_a = m_a / A
  lda m_a
  sta m_q
  lda m_a+1
  sta m_q+1
  rts

; ---------------- hot daruma knock out what they hit ----------------
hot_daruma:
  ldx #0
@d:
  lda e_type,x
  cmp #A_DARUMA
  bne @nd
  lda e_hot,x
  beq @nd
  stx t9
  ldy #0
@e:
  lda e_type,y
  beq @ne
  cmp #A_DARUMA
  beq @ne
  lda e_st,y
  cmp #ES_KICK
  beq @ne
  cmp #ES_WAIT
  beq @ne
  cmp #ES_SPAWN
  beq @ne
  lda e_xh,y
  sec
  sbc e_xh,x
  jsr abs8
  cmp #12
  bcs @ne
  lda e_yh,y
  sec
  sbc e_yh,x
  jsr abs8
  cmp #12
  bcs @ne
  ; hit
  sty t10
  lda e_type,y              ; the oni and the kasa-obake can't be beaten: a hot daruma only stuns them
  cmp #A_ONI                ; (こあ2 2026-12-15「からかさおばけもアオベエと同じく倒せない敵に」)
  beq @hstun
  cmp #A_KASA
  bne @ko
@hstun:
  ldx t10
  lda e_st,x
  cmp #ES_STUN
  beq :+
  cmp #ES_FALL
  beq :+
  lda #170                  ; the oni 170 frames, the kasa-obake 200 (as the gust)
  ldy e_type,x
  cpy #A_KASA
  bne @hs
  lda #200
@hs:
  jsr stun
: ldx t9
  jsr turn
  jmp @ne2
@ko:
  ldx t10
  jsr kick_off
@ne2:
  ldx t9
  ldy t10
@ne:
  iny
  cpy #NA
  beq @nd
  jmp @e                    ; (past a branch's reach since the kasa-obake joined the oni here)
@nd:
  inx
  cpx #NA
  beq @dr
  jmp @d
@dr:
  rts

; ---------------- jumping over them scores ----------------
jump_over:
  lda p_st
  cmp #ST_AIR
  beq :+
  jmp @dec
: lda #0
  sta wk_n
  ldx #0
@l:
  lda e_type,x
  beq @n
  cmp #A_ONI
  beq @n
  jsr out_of_play
  bcs @n
  lda e_over,x
  bne @n
  lda e_xx,x
  bne @n
  ; a = wdx(ox, e.x), b = wdx(P.x, e.x): crossed when a * b <= 0, ox != P.x, |a| < 40
  lda p_ox
  cmp p_x+1
  beq @n
  jsr wdx_px
  sta t0
  jsr abs8
  cmp #40
  bcs @n
  lda p_x+1
  jsr wdx_px
  sta t1
  beq @y
  lda t0
  beq @y
  eor t1
  bpl @n
@y:                       ; P.y < e.y - 12 && P.y > e.y - 48
  lda e_yh,x
  sec
  sbc #12
  bcc @n
  cmp p_y+1
  bcc @n
  beq @n
  lda e_yh,x
  sec
  sbc #48
  bcc :+
  cmp p_y+1
  bcs @n
: lda #30
  sta e_over,x
  inc wk_n
@n:
  inx
  cpx #NA
  bne @l
  ldy wk_n
  beq @dec
  cpy #4
  bcc :+
  ldy #3
: lda jo_pop-1,y
  sta sc_pop
  lda #PAL_CYAN
  sta sc_pal
  lda p_x+1
  sta sc_x
  lda p_y+1
  sec
  sbc #24
  sta sc_y
  jsr score_pop
  lda #SFX_ITEM
  jsr sfx
@dec:
  ldx #0
: lda e_over,x
  beq :+
  dec e_over,x
: inx
  cpx #NA
  bne :--
  rts
jo_pop: .byte POP_100, POP_300, POP_600

; ---------------- touching them ----------------
contact:
  lda p_inv
  beq :+
  rts
: ldx #0
@l:
  lda e_type,x
  bne :+
  jmp @n
: jsr out_of_play
  bcc :+
  jmp @n
: lda e_xx,x
  beq :+
  jmp @n
: lda e_type,x
  cmp #A_ONI
  bne @small
  ; tall: |dx| < 8.5, P.y > e.y - 33, P.y - 12 < e.y, not stunned
  lda e_st,x
  cmp #ES_STUN
  beq @n
  lda p_x+1
  jsr wdx_px
  jsr abs8
  cmp #9
  bcs @n
  lda e_yh,x
  sec
  sbc #33
  bcc :+
  cmp p_y+1
  bcs @n
: lda p_y+1
  sec
  sbc #12
  bcc @die
  cmp e_yh,x
  bcs @n
@die:
  lda #1
  sta p_dead
  rts
@small:
  lda p_x+1
  jsr wdx_px
  jsr abs8
  cmp #7
  bcs @n
  lda e_yh,x
  sec
  sbc p_y+1
  jsr abs8
  cmp #8
  bcs @n
  lda e_st,x
  cmp #ES_STUN
  bne @nst
  lda e_type,x              ; a stunned kasa-obake is harmless but can't be kicked, like the oni
  cmp #A_KASA
  beq @n
  bne @kick
@nst:
  lda e_hot,x
  bne @kick
  lda #1
  sta p_dead
  rts
@kick:
  jsr kick_off
@n:
  inx
  cpx #NA
  beq :+
  jmp @l
: ; the onibi
  lda ob_on
  beq @r
  lda ob_stun
  bne @r
  lda ob_xh
  sec
  sbc p_x+1
  jsr abs8
  cmp #7
  bcs @r
  lda p_y+1
  sec
  sbc #7
  sec
  sbc ob_yh
  jsr abs8
  cmp #8
  bcs @r
  lda #1
  sta p_dead
@r:
  ; a gust stuns the onibi
  lda ob_on
  beq @x
  lda gust_t
  cmp #3
  bcc @x
  cmp #12
  bcs @x
  lda #22
  jsr @gd
  sta t0
  lda ob_xh
  sec
  sbc t0
  jsr abs8
  cmp #24
  bcs @x
  lda gust_y
  sec
  sbc #8
  sta t0
  lda ob_yh
  sec
  sbc t0
  jsr abs8
  cmp #14
  bcs @x
  lda #120
  sta ob_stun
@x:
  rts
@gd:
  ldy gust_dir
  bpl :+
  eor #$ff
  clc
  adc #1
: clc
  adc gust_x
  rts

; ---------------- a floor that blinks away under an enemy (5面, as the arcade's stepEnemy) ----------------
.segment "FIXED"
; stun_drop: X stunned (not off a ladder) with nothing under it drops where it is, still stunned
stun_drop:
  lda e_pre,x
  cmp #ES_CLIMB
  beq @r
  lda e_xh,x
  jsr sup_at
  bne @r
  lda #77
  jsr grav
  jsr fall_land
  bcc :+
  lda #0
  sta e_vyl,x
  sta e_vyh,x
: lda e_yh,x
  cmp #230
  bcc @r
  lda #216
  sta e_yh,x
  lda #0
  sta e_yl,x
  sta e_vyl,x
  sta e_vyh,x
@r:
  rts
; walk_drop: X walking or crouching with nothing under it falls instead of pacing on thin air (carry set)
walk_drop:
  lda e_st,x
  cmp #ES_WALK
  beq :+
  cmp #ES_CROUCH
  bne @no
: lda e_xh,x
  jsr sup_at
  bne @no
  lda #ES_FALL
  sta e_st,x
  lda #0
  sta e_vyl,x
  sta e_vyh,x
  sta e_vxl,x
  sta e_vxh,x
  sec
  rts
@no:
  clc
  rts
