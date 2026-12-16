; GHOST TRAIN (SFC) — the bosses (game.js bossStart … bossDie, claude/sfc-ghost-spec.md §14)
; Code in bank $82 (CODE2): called with jsl; the data bank is $80 on entry and on return.
;
; The loop: past bossX the course repeats every lap (st_lap). While the boss lives, the cart passing bossX + 3 lap slides
; everything back 2 laps (shiftWorld); once it is dead the world skips ahead to near the station. The layers keep
; scrolling smoothly through a shift: WorldShift moves their scroll offset (ll_xoff) the other way, and the world's
; source columns with it (ll_coff; its laps are copies of each other and 2 lap is a multiple of 8).

B_NONE = 0
B_FIGHT = 1
B_DEAD = 2

.segment "BSS"
bo_k: .res 2                 ; the stage's boss: 0 none, 1 ring, 2 clock, 3 storm, 4 manor
bo_on: .res 2                ; B_NONE until the cart reaches bossX, B_FIGHT, B_DEAD
bo_wait: .res 2              ; 1 = after a miss: waits until the cart is past bossX again (bossReset)
bo_st: .res 2
bo_t: .res 2
bo_t2: .res 2                ; frames since it fell
bo_hp: .res 2                ; ×16 (the beam takes 16 a frame)
bo_max: .res 2
bo_hit: .res 2
bo_cyc: .res 2
bo_sx: .res 2                ; on screen (8.8)
bo_sy: .res 2

.segment "CODE2"

; BossLoad: the stage's boss (pack.js: st_flags bits 4-6)
BossLoad:
  AI16
  lda st_flags
  lsr
  lsr
  lsr
  lsr
  and #7
  sta bo_k
  stz bo_on
  stz bo_wait
  rtl

; BossRespawn (SpawnAt): the layers' loop offsets back to 0 (the camera jumps anyway); a live boss waits for the cart
; to come round to bossX again, then starts over its entrance (bossReset)
BossRespawn:
  AI16
  ldx #0
: stz ll_xoff,x
  stz ll_coff,x
  inx
  inx
  cpx #LL_N*2
  bne :-
  lda bo_on
  cmp #B_FIGHT
  bne :+
  lda #1
  sta bo_wait
  stz bo_st
  stz bo_t
: rtl

; BossStep (StepPlay, after the camera): start, the boss's own step, the loop
BossStep:
  AI16
  lda bo_k
  bne :+
  rtl
: lda bo_on
  bne @on
  lda c_x+1                  ; bossStart at bossX
  sec
  sbc st_bossx
  bmi @r
  lda #B_FIGHT
  sta bo_on
  jsr BossStart
@r: rtl
@on:
  cmp #B_FIGHT
  bne @dead
  lda bo_wait
  beq :+
  lda c_x+1
  sec
  sbc st_bossx
  bmi @loop
  stz bo_wait
: inc bo_t
  lda bo_hit
  beq :+
  dec bo_hit
: lda bo_hp
  beq @die
  bmi @die
@loop:
  ; past bossX + 3 lap: back 2 laps
  lda st_lap
  asl
  adc st_lap
  adc st_bossx
  sta t0
  lda c_x+1
  sec
  sbc t0
  bmi @r2
  lda st_lap
  asl
  eor #$FFFF
  inc a
  jsr WorldShift
@r2: rtl
@die:
  jsr BossDie
  rtl
@dead:
  inc bo_t2
  rtl

BossStart:
  .a16
  stz bo_st
  stz bo_t
  stz bo_t2
  stz bo_hit
  stz bo_cyc
  lda bo_k
  asl
  tax
  lda f:B_HP-2,x
  sta bo_hp
  sta bo_max
  rts
; hit points (game.js bossStart, NORMAL), ×16
B_HP: .word 250*16, 360*16, 300*16, 120*16

; BossDie: skip ahead so the station comes soon. The browser jumps to the fifth lap; here the jump is a whole number
; of 2 laps (the world's tiles repeat only every 2 laps): the most that still leaves the cart 200 px short of the station
BossDie:
  .a16
  lda #B_DEAD
  sta bo_on
  stz bo_t2
  stz t2                     ; the jump so far
  lda st_goal
  sec
  sbc #200
  sec
  sbc c_x+1
  sta t1                     ; room left
  lda st_lap
  asl
  sta t0
@l: lda t1
  sec
  sbc t0
  bmi @go
  sta t1
  lda t2
  clc
  adc t0
  sta t2
  bra @l
@go: lda t2
  beq :+
  jsr WorldShift
: rts

; WorldShift: A = dx (signed; the browser's shiftWorld): the cart, the camera and everything in the world move by dx,
; the layers' offsets by −dx (so nothing seen jumps)
WorldShift:
  .a16
  .i16
  sta t6
  ; the cart (whole pixels in c_x+1, sign in c_x+3) and the camera
  clc
  adc c_x+1
  sta c_x+1
  lda t6
  clc
  adc cam_x+2
  sta cam_x+2
  ; on a rail: the same piece of rail dx away
  lda c_rail
  cmp #$FFFF
  beq @air
  tax
  lda rails,x
  clc
  adc t6
  sta t0
  ldx #0
  ldy n_rails
@rl: lda rails,x
  cmp t0
  beq @rf
  txa
  clc
  adc #RAIL_SZ
  tax
  dey
  bne @rl
  bra @air
@rf: stx c_rail
@air:
  ; ghosts, pops, sparks
  ldx #0
@g: lda g_st,x
  beq :+
  lda g_x,x
  clc
  adc t6
  sta g_x,x
: inx
  inx
  cpx #MAXG*2
  bne @g
  ldx #0
@p: lda pop_t,x
  beq :+
  lda pop_x,x
  clc
  adc t6
  sta pop_x,x
: inx
  inx
  cpx #MAXPOP*2
  bne @p
  ldx #0
@f: lda fx_t,x
  beq :+
  lda fx_x,x
  clc
  adc t6
  sta fx_x,x
: inx
  inx
  cpx #MAXFX*2
  bne @f
  ; the layers: the world exactly (its source columns too), mid and far at their parallax
  lda ll_xoff
  sec
  sbc t6
  sta ll_xoff
  lda t6
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  eor #$FFFF
  inc a
  clc
  adc ll_coff
  sta ll_coff
  ldx #2
  jsr ParOff
  ldx #4
  jsr ParOff
  rts

; ParOff: X = layer×2 (mid / far): its offset by −dx at its parallax (LayerX's factors). A layer that repeats needs
; nothing else; the long mid strip (stage flag 8) takes its source columns back by whole 640 px cycles, the nearest
; to its offset (the strip repeats the 640 px picture away from the set pieces)
ParOff:
  .a16
  phx
  ldy #90
  cpx #2
  bne :+
  lda st_flags
  and #4
  beq :++
: ldy #38
: lda t6
  jsr MulF2
  plx
  eor #$FFFF
  inc a
  clc
  adc ll_xoff,x
  sta ll_xoff,x
  lda ll_cyc,x
  bne @d
  ; coff = −(nearest multiple of 640 to xoff) / 8 … in columns, kept as a multiple of 80
  lda ll_xoff,x
  stz t0
  bmi @neg
@pl: cmp #320
  bcc @set
  sec
  sbc #640
  pha
  lda t0
  sec
  sbc #80
  sta t0
  pla
  bra @pl
@neg: cmp #.loword(-320)
  bcs @set
  clc
  adc #640
  pha
  lda t0
  clc
  adc #80
  sta t0
  pla
  bra @neg
@set: lda t0
  eor #$FFFF
  inc a
  sta ll_coff,x
@d: rts

; MulF2: A (signed 16) × Y (0-127) / 256 → A (game.s MulF, for this bank)
MulF2:
  .a16
  .i16
  A8
  sta M7A
  xba
  sta M7A
  tya
  sta M7B
  A16
  lda MPYL+1
  rts
