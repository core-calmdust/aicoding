; GHOST TRAIN (SFC) — THUNDERHEAD, the third boss (game.js stepStorm, stormCall, drawThunder; claude/sfc-ghost-spec.md §14)
; A storm cloud with a face rides the sky over the track. While it drifts it rides high; to charge it comes down beside
; the cart and bares its heart (the weak point: light it), and calls lightning onto the rail ahead: a spot marked with
; the column the bolt will fill, the cart's dotted outline and a count. When the bolt falls the cart must not be within
; 13 px of it: speed up or brake. A strike is only called where either way out is clear for a player who reacts 22
; frames late on whole rail (stormCall).
;
; stormCall rides the cart's three paces 150 frames ahead and more: here that ride is made over SIM_D frames (SC_STEPS
; a frame, from a snapshot), and the strike is called SIM_D frames after the snapshot, at the frame the browser would
; have looked from: everything is counted from the snapshot (j = the browser's frame + SIM_D), the other paces branch at
; the reaction's end (SIM_BR = 22 + SIM_D).
; Code in bank $82 (CODE2, with boss.s).

SIM_D = 48                  ; (room for the frames a bolt falls in: the ride waits then, they are the busiest)
SIM_BR = 22 + SIM_D
SIMN = 150 + 14 + SIM_D + 1          ; frames of each ride (j 0 … SIMN − 1)
SC_STEPS = 16                ; (499 steps: done in 32 frames, the bolts' frames left out)
sr_x = $7F9800              ; per path its x frame by frame from the snapshot (3 × SIMN words; bank $7F: $0000-$97FF the
                            ; layers' luts and counts (stage.s LUT0 …, REF0 …), $A000 their free stacks, $C000- scenes and cards)
NSTRIKE = 3
; THUNDERHEAD's poses: the body 0-3 (drifting, blinking, charging, fallen), then the small ones (tools/extract-boss.js)
ST_H = 4                    ; + the heart's turn (0-1)
ST_FK = 6                   ; + the flicker inside (3)
ST_RN = 9
ST_CL = 10                  ; + level (its crackle still: VRAM's slots are short)
ST_GC = 14
ST_NL = 15                  ; + count − 1 ('l'); ST_NP 'p'
ST_NP = 19
ST_RG = 23                  ; + r (12, 10, 8) × 2 + 'l'
ST_MK = 29                  ; + 'l'
ST_CD = 31                  ; + 'l'
ST_HINT = 33
ST_BS = 34                  ; + (1 − hot) × 11 + (dx + 20) / 4
ST_BF = 56                  ; + (1 − hot) × 2 + right
ST_BI = 60                  ; + (1 − hot)
ST_BK = 62                  ; + 'l'
ST_PTR = 64
ST_LIT = 65
ST_CELL = 66

.segment "ZEROPAGE"
sk_x: .res 2*NSTRIKE        ; the strikes: the spot (world px)
sk_y: .res 2*NSTRIKE
sk_t: .res 2*NSTRIKE        ;   frames to the bolt
sk_T: .res 2*NSTRIKE        ;   its count from the call (u = 1 − t / T); once it falls, the bolt's frame (its jags)
sk_b: .res 2*NSTRIKE        ;   the bolt's frames left (0: none; free when t and b are 0)
th_fla: .res 2              ; the screen's flash: frames left (low), 1 = CGWSEL / HDMA changed for it (high; hdma.s)

th_n = ck_cog               ; strikes still to call this charge
th_ct = ck_cogt             ; bo_t of the last call
th_fast = ck_ph             ; 1 = under half its life
th_pair = ck_pa             ; the ride being made is for a pair
th_op = ck_tt               ; frames the heart is still bare (set at each call: game.js B.open, STORM_OPEN)
STORM_OPEN = 48             ; (こあ 2026-12-19: it was bare the whole charge, and fell to one long beam)
STORM_OPEN_EZ = 64

.segment "HIBSS"
tr_on: .res 2               ; the ride: 0 none, 1 being made, 2 made
tr_age: .res 2              ; frames since its snapshot
tr_j: .res 2                ; the next frame of the path being made
tr_p: .res 2                ;   that path × SIMN × 2 (0 the pace held, then the two others)
tr_w: .res 2                ;   its x (whole px), fraction, speed (8.8), rail ($FFFF off), the speed it eases to
tr_f: .res 2
tr_v: .res 2
tr_r: .res 2
tr_wt: .res 2
tr_wa: .res 2*3             ; the wanted speeds of the three paths
tr_bw: .res 2               ; the held pace's state at SIM_BR (the others go on from it)
tr_bf: .res 2
tr_bv: .res 2
tr_br: .res 2
sp_brk: .res 2*3            ; per path the first frame off the rail (SIMN: none)
tr_nmi: .res 2              ; nmi_count at the last SimRun (more than one since: the frame ran late, fewer steps)

.segment "CODE2"

; StormInit (BossStart, BossRespawn): no strikes, no ride, no flash
StormInit:
  .a16
  .i16
  ldx #0
: stz sk_t,x
  stz sk_b,x
  inx
  inx
  cpx #NSTRIKE*2
  bne :-
  stz th_op
  lda #0
  sta f:tr_on
  lda th_fla                 ; (the flash's registers given back by NMI)
  and #$FF00
  sta th_fla
  rts

; StormShift (WorldShift): the strikes dx along, the ride (made from the old place) dropped
StormShift:
  .a16
  .i16
  ldx #0
: lda sk_x,x
  clc
  adc t6
  sta sk_x,x
  inx
  inx
  cpx #NSTRIKE*2
  bne :-
  lda #0
  sta f:tr_on
  rts

StormStep:
  .a16
  .i16
  ; fast: under half its life
  stz th_fast
  lda bo_max
  lsr
  cmp bo_hp
  beq :+
  bcc :+
  inc th_fast
:
  ; ---- the strikes count down; the bolt falls at 0 (the screen flashes, it shakes), and while it lasts it takes the
  ; cart within 13 px
  ldx #0
@k: lda sk_t,x
  beq @kb
  dec a
  sta sk_t,x
  bne @kn
  lda #10
  sta sk_b,x
  SFX SFX_THUD
  lda frame                  ; (its jags from this frame)
  sta sk_T,x
  lda th_fla
  and #$FF00
  ora #6
  sta th_fla
  lda #6
  sta shake
@kb: lda sk_b,x
  beq @kn
  dec a
  sta sk_b,x
  lda c_inv
  bne @kn
  lda c_x+1
  sec
  sbc sk_x,x
  bpl :+
  eor #$FFFF
  inc a
: cmp #13
  bcs @kn
  lda #1
  sta bo_kill
  rts
@kn: inx
  inx
  cpx #NSTRIKE*2
  bne @k
  ; ---- where it rides: the cart on screen (its y in world lines, its x 64 here)
  lda c_y
  jsr BAsr6
  sec
  sbc cam_y+2
  sta bq0                    ; csy
  lda c_x+1
  sec
  sbc cam_x+2
  sta bq1                    ; csx
  stz bq4                    ; ch
  lda bo_st
  cmp #2
  bne :+
  inc bq4
:
  ; ty = (ch ? csy − 90 : max(16, csy − 112)) + sin(t / 37) × (ch ? 3 : 5)
  lda bo_t
  ldy #$011A
  jsr Ang
  jsr SinA
  ldy #5
  ldx bq4
  beq :+
  ldy #3
: jsr MulF2
  sta bq3
  lda bq0
  ldx bq4
  beq :+
  sec
  sbc #90
  bra :++
: sec
  sbc #112
  cmp #16
  bpl :+
  lda #16
: clc
  adc bq3
  asl
  asl
  asl
  asl
  sta bq3                    ; ty (12.4)
  ; tx = ch ? csx + 60 : 188 (here 152)
  lda #152
  ldx bq4
  beq :+
  lda bq1
  clc
  adc #60
: asl
  asl
  asl
  asl
  sta bq5                    ; tx (12.4)
  lda bo_st
  bne @fly
  ; entering: eases in (0.04) at its height
  lda bq5
  sec
  sbc bo_sx
  ldy #10
  jsr MulF2
  clc
  adc bo_sx
  sta bo_sx
  lda bq3
  sta bo_sy
  jsr RingWhere
  lda bo_t
  cmp #91
  bcc :+
  lda #1
  sta bo_st
  stz bo_t
: rts
@fly:
  ; sways about it (sin(t / 90) × (ch ? 8 : 22)), easing (ch ? 0.07 : 0.04), its height 0.06
  lda bo_t
  ldy #$0074
  jsr Ang
  jsr SinA
  ldy #22
  ldx bq4
  beq :+
  ldy #8
: jsr MulF2
  asl
  asl
  asl
  asl
  clc
  adc bq5
  sec
  sbc bo_sx
  ldy #10
  ldx bq4
  beq :+
  ldy #18
: jsr MulF2
  clc
  adc bo_sx
  sta bo_sx
  lda bq3
  sec
  sbc bo_sy
  ldy #15
  jsr MulF2
  clc
  adc bo_sy
  sta bo_sy
  jsr RingWhere
  lda bo_st
  cmp #2
  beq @charge
  ; ---- drifting: after 70 frames (45 when fast) it charges, to call 3 strikes (4 when fast)
  ldx #70
  lda th_fast
  beq :+
  ldx #45
: txa
  cmp bo_t
  bcs @r
  lda #2
  sta bo_st
  stz bo_t
  SFX SFX_HAT
  lda th_fast                ; (EASY: 3 always)
  and f:d_hard
  clc
  adc #3
  sta th_n
  lda #.loword(-99)
  sta th_ct
@r: rts
@charge:
  ; ---- charging: the heart (x, y + 30) bared for th_op frames after each call: light it then
  lda th_op
  beq :+
  dec th_op
: lda bo_wx
  sta bqx
  sta t0
  lda bo_wy
  clc
  adc #30
  sta bqy
  sta t1
  lda #10
  sta t2
  lda th_op
  beq @dark
  ldx #0
  jsl InBeamL
  bcc @dark
  lda bo_hp
  sec
  sbc f:EZ+EZ_H14           ; (EASY × 1.4)
  sta bo_hp
  lda #4
  sta bo_hit
  jsl SndHit6
  lda frame
  and #3
  bne @dark
  lda #2
  sta t0
  lda frame                  ; ± 7 about the heart
  asl
  asl
  asl
  eor frame
  and #15
  cmp #14
  bcc :+
  sbc #4
: sec
  sbc #7
  clc
  adc bqx
  tax
  ldy bqy
  lda #SC_L
  jsl SparksL
@dark:
  lda bo_hp
  beq :+
  bpl @live
: jsr StormInit              ; (bossDie at the heart: the strikes gone)
  lda bqx
  sta bo_wx
  lda bqy
  sec
  sbc #18
  sta bo_wy
  jmp BossDie
@live:
  ; the ride being made: SC_STEPS more of it; SIM_D frames on from its snapshot, the call from it
  lda f:tr_on
  beq @try
  ldx #0
: lda sk_b,x
  bne :+
  inx
  inx
  cpx #NSTRIKE*2
  bne :-
  jsr SimRun
: lda f:tr_age
  inc a
  sta f:tr_age
  cmp #SIM_D
  bcs @call
  jmp @end                   ; (out of a branch's reach since the heart's th_op)
@call:
  jsr StormCall
  lda #0                     ; (carry kept)
  sta f:tr_on
  bcc :+
  lda bo_t                   ; none: the next try in 12 frames (each try is SIM_D frames of the ride's work)
  sec
  sbc #39
  sta th_ct                  ; (12 frames)
  bra @end
: SFX SFX_SPIT
  ldx #STORM_OPEN_EZ         ; the heart bared
  lda f:d_hard
  beq :+
  ldx #STORM_OPEN
: stx th_op
  dec th_n
  lda bo_t
  sta th_ct
  bra @end
@try:
  ; a call: strikes left, past frame 20, 50 since the last, none still more than 45 off, the cart on the rail
  lda th_n
  beq @end
  lda bo_t
  cmp #21
  bcc @end
  sec
  sbc th_ct
  bmi :+
  cmp #51
  bcc @end
: lda c_rail
  cmp #$FFFF
  beq @end
  ldx #0
: lda sk_t,x
  cmp #46
  bcs @end
  inx
  inx
  cpx #NSTRIKE*2
  bne :-
  ; (a pair when angry, every other call, with no strike about)
  stz th_pair
  lda th_fast
  beq :++
  lda th_n
  lsr
  bcs :++
  ldx #0
: lda sk_t,x
  ora sk_b,x
  bne :+
  inx
  inx
  cpx #NSTRIKE*2
  bne :-
  inc th_pair
: jsr SimStart
@end:
  ; back to drifting after 150 frames with no strike about and none left to call (or after 340)
  lda bo_t
  cmp #151
  bcc @r2
  ldx #0
: lda sk_t,x
  ora sk_b,x
  bne @r2
  inx
  inx
  cpx #NSTRIKE*2
  bne :-
  lda f:tr_on
  bne @r2
  lda th_n
  beq :+
  lda bo_t
  cmp #341
  bcc @r2
: lda #1
  sta bo_st
  stz bo_t
  inc bo_cyc
  stz th_op
@r2: rts

; ---- the ride (stormCall's run): the cart as OnRail moves it (its speed eases 1/32 a frame to the one wanted, the
; slope's pull 0.05 of it, clamped), from a snapshot. Path 0 holds the pace held now; paths 1 and 2 the other two, from
; SIM_BR. Off the end of a rail with none after it, the path is off the rail from that frame (sp_brk) and runs on flat.
SimStart:
  .a16
  .i16
  lda #1
  sta f:tr_on
  lda #0
  sta f:tr_age
  sta f:tr_j
  sta f:tr_p
  lda #SIMN
  sta f:sp_brk
  sta f:sp_brk+2
  sta f:sp_brk+4
  lda c_x+1
  sta f:tr_w
  lda c_x
  and #$FF
  sta f:tr_f
  lda c_vx
  sta f:tr_v
  lda c_rail
  sta f:tr_r
  ; the pace held now and the others: → fast / cruise, slow; ← slow / fast, cruise; none: cruise / fast, slow
  lda in_bits
  bit #PAD_RIGHT
  beq :+
  lda st_fast
  ldx st_cruise
  ldy st_slow
  bra @w
: bit #PAD_LEFT
  beq :+
  lda st_slow
  ldx st_fast
  ldy st_cruise
  bra @w
: lda st_cruise
  ldx st_fast
  ldy st_slow
@w: sta f:tr_wa
  sta f:tr_wt
  txa
  sta f:tr_wa+2
  tya
  sta f:tr_wa+4
  rts

; SimRun: SC_STEPS frames more of the ride (its state in bqa-bqh while it runs)
SimRun:
  .a16
  .i16
  lda f:tr_on
  cmp #1
  beq :+
  rts
: lda f:tr_w
  sta bqa
  lda f:tr_f
  sta bqb
  lda f:tr_v
  sta bqc
  lda f:tr_r
  sta bqd
  lda f:tr_wt
  sta bqe
  lda f:tr_j
  sta bqf
  lda f:tr_p
  sta bqg
  lda nmi_count              ; (the last frame ran late: a third of the steps; the ride then may not be done at SIM_D:
  sec                        ; no call, tried again)
  sbc f:tr_nmi
  tax
  lda nmi_count
  sta f:tr_nmi
  lda #SC_STEPS
  cpx #2
  bcc :+
  lda #SC_STEPS/3
: sta bqh
@s: lda bqf
  cmp #SIMN
  bcc @go
  ; this path made: the next from the branch, or all made
  lda bqg
  clc
  adc #SIMN*2
  sta bqg
  cmp #SIMN*2*3
  bcc :+
  lda #2
  sta f:tr_on
  jmp @out
: lda f:tr_bw
  sta bqa
  lda f:tr_bf
  sta bqb
  lda f:tr_bv
  sta bqc
  lda f:tr_br
  sta bqd
  lda bqg                    ; (its wanted speed: tr_wa + path × 2)
  ldx #2
  cmp #SIMN*2*2
  bcc :+
  ldx #4
: lda f:tr_wa,x
  sta bqe
  lda f:sp_brk               ; (off the rail before the branch: so is it)
  cmp #SIM_BR+1
  bcc :+
  lda #SIMN
: sta f:sp_brk,x
  lda #SIM_BR
  sta bqf
@go:
  ; its x now
  asl
  clc
  adc bqg
  tax
  lda bqa
  sta f:sr_x,x
  ; the slope under it (RailAt's: at the whole x, clamped to the rail)
  stz t0
  ldx bqd
  cpx #$FFFF
  beq @fl
  lda bqa
  sec
  sbc rails,x
  bpl :+
  lda #0
: sta t4
  lda rails+2,x
  sec
  sbc rails,x
  cmp t4
  bcs :+
  sta t4
: lda t4
  jsl RailSlopeL
  ldy #13                    ; × 0.05
  jsr MulF2
  sta t0
@fl:
  ; the speed: + (wanted − v) / 32 (arithmetic), + the slope's pull, clamped
  lda bqe
  sec
  sbc bqc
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
  clc
  adc bqc
  clc
  adc t0
  cmp #K_VMIN
  bpl :+
  lda #K_VMIN
: cmp #K_VMAX
  bmi :+
  lda #K_VMAX
: sta bqc
  ; x += v
  clc
  adc bqb
  pha
  and #$FF
  sta bqb
  pla
  xba
  and #$FF
  clc
  adc bqa
  sta bqa
  ; past its rail's end: the one after it, or off
@e: ldx bqd
  cpx #$FFFF
  beq @nx
  cmp rails+2,x
  bmi @nx
  lda rails+9,x
  and #$FF
  bne :+
  lda #$FFFF
  sta bqd
  lda bqg                    ; sp_brk[path] = j + 1 (path × SIMN × 2 → × 2)
  jsr PathNo
  lda bqf
  inc a
  sta f:sp_brk,x
  bra @nx
: lda rails+10,x
  and #$FF
  jsr RailOff
  sta bqd
  lda bqa
  bra @e
@nx:
  ; the held pace's state at the branch
  inc bqf
  lda bqg
  bne :+
  lda bqf
  cmp #SIM_BR
  bne :+
  lda bqa
  sta f:tr_bw
  lda bqb
  sta f:tr_bf
  lda bqc
  sta f:tr_bv
  lda bqd
  sta f:tr_br
: dec bqh
  beq @out
  jmp @s
@out:
  lda bqa
  sta f:tr_w
  lda bqb
  sta f:tr_f
  lda bqc
  sta f:tr_v
  lda bqd
  sta f:tr_r
  lda bqe
  sta f:tr_wt
  lda bqf
  sta f:tr_j
  lda bqg
  sta f:tr_p
  rts

; PathNo: A = path × SIMN × 2 → X = path × 2
PathNo:
  .a16
  ldx #0
  cmp #SIMN*2
  bcc :+
  ldx #2
  cmp #SIMN*2*2
  bcc :+
  ldx #4
: rts

; SpAt: A = j, X = path × SIMN × 2 → A = its x then. Keeps X, Y.
SpAt:
  .a16
  .i16
  phx
  asl
  stx t7
  clc
  adc t7
  tax
  lda f:sr_x,x
  plx
  rts

; StormCall (stormCall, once the ride is made): for T in 110, 100, 120, 90, 130, 140, 150 the spot where the held pace
; puts the cart T frames on (j = T + SIM_D), if that path is on whole rail from 10 to T + 14 and a way out keeps clear
; (CLR 26 px; a pair: one where each other pace would be, 32 px from the held one). Carry clear: called.
STORM_T: .word 110, 100, 120, 90, 130, 140, 150
StormCall:
  .a16
  .i16
  lda bo_st                  ; (still charging, still alive)
  cmp #2
  beq @j1
  jmp @no
@j1:
  lda f:tr_on
  cmp #2
  beq @j2
  jmp @no
@j2:
  ; (the pace held at the snapshot still held: else the ride is stale, no call)
  lda in_bits
  bit #PAD_RIGHT
  beq :+
  lda st_fast
  bra :+++
: bit #PAD_LEFT
  beq :+
  lda st_slow
  bra :++
: lda st_cruise
: cmp f:tr_wa
  beq :+
  jmp @no
: stz bq0
@t: ldx bq0
  lda f:STORM_T,x
  clc
  adc #SIM_D
  sta bq1                    ; j
  clc
  adc #14
  sta bq2                    ; jE
  ldx #0
  lda bq1
  jsr SpAt
  sta bq3                    ; x
  ; the held pace on whole rail with no broken rail near, frames 10 … T + 14
  lda f:sp_brk
  cmp bq2
  bcs @j3
  jmp @n
@j3:
  bne @j4
  jmp @n
@j4:
  lda #10+SIM_D
  jsr SpAt
  sec
  sbc #30
  sta bqf
  lda bq2
  jsr SpAt
  clc
  adc #30
  sta bqe
  jsr GapsClear
  bcs @j5
  jmp @n
@j5:
  ; the faster and the slower of the other two
  ldx #SIMN*2
  lda bq1
  jsr SpAt
  sta bq4
  ldx #SIMN*2*2
  lda bq1
  jsr SpAt
  cmp bq4
  bcs :+
  sta bq5                    ; path 2 slower
  lda #SIMN*2
  sta bq6
  lda #SIMN*2*2
  sta bq7
  bra :++
: sta bq5                    ; path 2 faster (or level)
  lda bq4
  pha
  lda bq5
  sta bq4
  pla
  sta bq5
  lda #SIMN*2*2
  sta bq6
  lda #SIMN*2
  sta bq7
: lda th_pair
  beq @one
  ; the pair: speeding up meets one, braking the other, the pace held neither
  lda bq4
  sec
  sbc bq3
  cmp #32
  bmi @n
  lda bq3
  sec
  sbc bq5
  cmp #32
  bmi @n
  lda bq3
  jsr Spot
  bcs @n
  lda bq5
  jsr Spot
  bcs @n
  sta bq9
  lda bq4
  jsr Spot
  bcs @n
  ldy bq4
  jsr StrikeAdd
  lda bq9
  ldy bq5
  jsr StrikeAdd
  clc
  rts
@n: inc bq0
  inc bq0
  lda bq0
  cmp #14
  bcs @j6
  jmp @t
@j6:
@no: sec
  rts
@one:
  ; one: either way out keeps CLR clear at T, on whole rail, out of the bolts already called
  lda bq4
  sec
  sbc bq3
  cmp #27
  bmi @s
  ldx bq6
  jsr AltOk
  bcc @ok
@s: lda bq3
  sec
  sbc bq5
  cmp #27
  bmi @n
  ldx bq7
  jsr AltOk
  bcs @n
@ok: lda bq3
  jsr Spot
  bcs @n
  ldy bq3
  jsr StrikeAdd
  clc
  rts

; StrikeAdd: A = y, Y = x → a strike there in T (STORM_T[bq0])
StrikeAdd:
  .a16
  .i16
  pha
  ldx #0
: lda sk_t,x
  ora sk_b,x
  beq :+
  inx
  inx
  cpx #NSTRIKE*2
  bne :-
  pla
  rts
: pla
  sta sk_y,x
  tya
  sta sk_x,x
  stz sk_b,x
  phx
  ldx bq0
  lda f:STORM_T,x
  plx
  sta sk_t,x
  sta sk_T,x
  rts

; Spot (spot): A = x → carry clear and A = the rail's y there (the highest below the screen's top), with no broken
; rail within 40
Spot:
  .a16
  .i16
  sta bq8
  sec
  sbc #40
  sta bqf
  clc
  adc #80
  sta bqe
  jsr GapsClear
  bcc @no
  lda cam_y+2
  sec
  sbc #76
  sta bqd
  jmp RailBelow
@no: sec
  rts

; AltOk: X = another pace's path → carry clear if it is on whole rail with no broken rail near from SIM_BR to jE
; (before that it is the held pace's), and it keeps out of the bolts already called (frames t − 2 … t + 12)
AltOk:
  .a16
  .i16
  stx bqa
  txa
  jsr PathNo
  lda f:sp_brk,x
  cmp bq2
  bcc @bad
  beq @bad
  ldx bqa
  lda #SIM_BR
  jsr SpAt
  sec
  sbc #30
  sta bqf
  lda bq2
  jsr SpAt
  clc
  adc #30
  sta bqe
  jsr GapsClear
  bcc @bad
  ldy #0
@k: lda sk_b,y
  beq :+
  lda #0
  bra :++
: lda sk_t,y
  beq @kn
: clc
  adc #SIM_D-2
  cmp #SIM_D
  bcs :+
  lda #SIM_D
: sta bqb                    ; from
  lda sk_t,y
  clc
  adc #SIM_D+12
  cmp bq2
  bcc :+
  lda bq2
: sta bqc                    ; to
  cmp bqb
  bcc @kn
  ldx bqa
  lda bqb
  jsr SpAt
  sec
  sbc #20
  cmp sk_x,y
  bpl @kn
  lda bqc
  jsr SpAt
  clc
  adc #20
  cmp sk_x,y
  bmi @kn
  beq @kn
@bad: sec
  rts
@kn: iny
  iny
  cpy #NSTRIKE*2
  bne @k
  clc
  rts

; ---- the picture ----
; puffs the flicker plays in (game.js drawThunder's first five, each its (dx − 8, dy − 6))
FK_DX: .word .loword(-52), .loword(-32), .loword(-6), 20, 40
FK_DY: .word 12, 2, .loword(-4), 2, 12
; the rain: 16 of the browser's 40 drops (i = 0, 2, 5, 7 … 37): (i × 37) mod 120, (i × 53) mod 120
RN_X: .word 0, 74, 65, 19, 110, 101, 55, 9, 0, 74, 28, 19, 110, 64, 55, 9
RN_Y: .word 0, 106, 25, 11, 50, 36, 75, 61, 100, 86, 5, 111, 30, 16, 55, 41
; the burst's ring: 10 sparks on the upper half (a = i π / 10 − π): cos × 256, sin × 0.6 × 256
BK_C: .word .loword(-256), .loword(-243), .loword(-207), .loword(-150), .loword(-79), 0, 79, 150, 207, 243
BK_S: .word 0, .loword(-47), .loword(-90), .loword(-124), .loword(-146), .loword(-154), .loword(-146), .loword(-124), .loword(-90), .loword(-47)

StormDraw:
  .a16
  .i16
  lda bo_ox
  sta bq6                    ; x
  lda bo_oy
  sta bq7                    ; y (on screen)
  ; the flash (hit, every other 2 frames): OBJ palette 5 two steps paler (BOSS_FLASH's third)
  stz bq3
  lda bo_on
  cmp #B_FIGHT
  bne :+
  lda bo_hit
  beq :+
  lda frame
  and #2
  beq :+
  inc bq3
: lda bq3
  cmp ck_fl
  beq @pal
  sta ck_fl
  lda bq3
  beq :+
  lda #^BOSS_FLASH
  sta t7
  ldx #.loword(BOSS_FLASH)+64
  bra :++
: lda bo_pl+2
  sta t7
  ldx bo_pl
: ldy #32
  lda #208
  jsl CgPush
@pal:
  stz bq4                    ; charging
  lda bo_on
  cmp #B_FIGHT
  bne :+
  lda bo_st
  cmp #2
  bne :+
  inc bq4
:
  ; the pointer at the heart while it charges, not lit (blinking every 8 frames), LIGHT IT! the first two times
  lda bq4
  beq @np
  lda bo_hit
  bne @np
  lda th_op                  ; (only while the heart is bare)
  cmp #7
  bcc @np
  lda frame
  and #8
  bne :+
  lda #ST_PTR
  jsr BossTouch
  lda #ST_LIT
  jsr BossTouch
  bra @np
: lda bq6
  sec
  sbc #16
  sta bo_ox
  lda bq7
  clc
  adc #30
  sta bo_oy
  lda #ST_PTR
  jsr BossPose
  lda bo_cyc
  cmp #2
  bcs @np
  lda bq6
  sec
  sbc #28
  sta bo_ox
  lda bq7
  clc
  adc #42
  sta bo_oy
  lda #ST_LIT
  jsr BossPose
@np:
  ; the heart (bared after a call, blinking over its last 8 frames; or fallen): its colour and its sparks' turn with (f >> 2) & 3
  lda bq4
  beq @hd
  lda th_op
  beq @nh
  cmp #9
  bcs @hs
  lda frame
  and #2
  beq @nh
  bra @hs
@hd:
  lda bo_on
  cmp #B_DEAD
  bne @nh
@hs:
  lda bq6
  sta bo_ox
  lda bq7
  clc
  adc #30
  sta bo_oy
  lda frame
  lsr
  lsr
  and #1
  clc
  adc #ST_H
  jsr BossPose
@nh:
  ; the lightning flickering inside while it charges (f % 23 < 3 or f % 37 < 2: in puff (f / 23) % 5)
  lda bq4
  beq @nf
  lda frame
  ldx #23
  jsr Div8
  sta bq0
  cpx #3
  bcc :+
  lda frame
  ldx #37
  jsr Div8
  cpx #2
  bcs @nf
: lda bq0
  ldx #5
  jsr Div8
  txa
  asl
  tax
  lda f:FK_DX,x
  clc
  adc bq6
  sta bo_ox
  lda f:FK_DY,x
  clc
  adc bq7
  sta bo_oy
  lda frame
  ldx #7
  jsr Div8
  txa
  ldy #ST_FK
  cmp #2
  bcc :+
  iny
  cmp #5
  bcc :+
  iny
: tya
  jsr BossPose
@nf:
  jsr StrikesDraw
  ; the body: fallen, charging, blinking (f % 260 < 6), drifting
  ldy #3
  lda bo_on
  cmp #B_DEAD
  beq @bp
  ldy #2
  lda bq4
  bne @bp
  ldy #0                     ; (every 256 frames: the browser's 260)
  lda frame
  and #$FF
  cmp #6
  bcs @bp
  iny
@bp: lda bq6
  sta bo_ox
  lda bq7
  sta bo_oy
  lda bq3
  beq :+
  lda #$0200
: sta bo_fo
  tya
  jsr BodyPose
  jsr BodyDraw
  stz bo_fo
  lda bo_pp                  ; (BossPose reads p1)
  sta p1
  lda bo_pp+2
  sta p1+2
  ; the rain, behind it all; only while no strike is about (the sprites are short then)
  ldx #0
: lda sk_t,x
  ora sk_b,x
  bne @r
  inx
  inx
  cpx #NSTRIKE*2
  bne :-
  jmp RainDraw
@r: rts

; StrikesDraw: the strikes, the nearest first, in front of the cloud (as the browser draws them), each pass up to
; OAM's end less the body's cells: first the bolts and each strike's marks (the column, the count, the outline, the
; post, the ring), then the hint over the nearest (the first two rounds) and the charge's dots
StrikesDraw:
  .a16
  .i16
  lda bo_nc                  ; (room for the body)
  lsr
  eor #$FFFF
  sec
  adc #128
  sta f:bo_lim
  inc a
  sta f:bo_lim1
  stz bqj
  jsr @pass
  inc bqj
  jsr @pass
  lda #128
  sta f:bo_lim
  lda #129
  sta f:bo_lim1
  rts
@pass:
  stz bq5                    ; drawn (bits)
  lda #1
  sta bq0                    ; the nearest
@sk: lda #$FFFF
  sta bq1                    ; the best key
  ldx #0
  ldy #1
@sc: tya
  and bq5
  bne @sn
  lda sk_t,x
  ora sk_b,x
  beq @sn
  lda sk_b,x
  beq :+
  lda #0
  bra :++
: lda sk_t,x
: cmp bq1
  bcs @sn
  sta bq1
  stx bqb
  sty bq2
@sn: tya
  asl
  tay
  inx
  inx
  cpx #NSTRIKE*2
  bne @sc
  lda bq1
  cmp #$FFFF
  beq @d
  lda bq2
  tsb bq5
  ldx bqb
  jsr StrikeDraw
  stz bq0
  bra @sk
@d: rts

; RainDraw: drop i at x − 60 + (RN_X + 2f) mod 120 − ((ry − y) >> 3), ry = y + 30 + (RN_Y + 5f) mod 120
RainDraw:
  .a16
  .i16
  lda frame
  asl
  ldx #120
  jsr Div8
  stx bq0                    ; 2f mod 120
  lda frame
  asl
  asl
  adc frame
  ldx #120
  jsr Div8
  stx bq1                    ; 5f mod 120
  ldy #0
@d: tyx
  lda f:RN_Y,x
  clc
  adc bq1
  cmp #120
  bcc :+
  sbc #120
: clc
  adc #30
  sta bq2                    ; ry − y
  clc
  adc bq7
  sta bo_oy
  lda f:RN_X,x
  clc
  adc bq0
  cmp #120
  bcc :+
  sbc #120
: sec
  sbc #60
  clc
  adc bq6
  sta bo_ox
  lda bq2
  lsr
  lsr
  lsr
  eor #$FFFF
  sec
  adc bo_ox
  sta bo_ox
  phy
  lda #ST_RN
  jsr BossPose
  ply
  iny                        ; (8 of them, every other: the sprites are short while it charges)
  iny
  iny
  iny
  cpy #32
  bne @d
  rts

; StrikeDraw: X = the strike (bqb), bq6 / bq7 the cloud on screen
StrikeDraw:
  .a16
  .i16
  lda sk_x,x
  sec
  sbc cam_x+2
  sta bq8                    ; sx
  lda sk_y,x
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta bq9                    ; sy
  lda sk_b,x
  beq @j7
  lda bqj                    ; (the bolt in the first pass)
  bne :+
  jmp BoltDraw
: rts
@j7:
  ; u = 1 − t / T (× 256), on = (f >> (u > 0.7 ? 1 : 2)) & 1
  lda sk_t,x
  xba
  and #$FF00
  pha
  lda sk_T,x
  tax
  pla
  jsr Div8                   ; (T ≤ 150 < 256)
  cmp #256
  bcc :+
  lda #256
: eor #$FFFF
  sec
  adc #256
  sta bqa                    ; u × 256
  lda frame
  lsr
  ldx bqa
  cpx #180
  bcs :+
  lsr
: and #1
  sta bqc                    ; on
  lda bqj
  bne :+
  jmp @marks
:
  ; (the second pass) the hint over it, the first two rounds (the nearest strike's)
  lda bq0
  beq :+
  lda bo_cyc
  cmp #2
  bcs :+
  lda bq8
  sta bo_ox
  lda bq9
  sta bo_oy
  lda #ST_HINT
  jsr BossPose
: jmp @dots
@marks:
  ; the count (max(1, ceil(t / 40))), 'p' once u > 0.7
  ldx bqb
  lda sk_t,x
  clc
  adc #39
  ldx #40
  jsr Div8
  cmp #1
  bcs :+
  lda #1
: cmp #5
  bcc :+
  lda #4
: dec a
  clc
  adc #ST_NL
  ldx bqa
  cpx #180
  bcc :+
  adc #ST_NP-ST_NL-1         ; (carry set)
: tay
  lda bq8
  sta bo_ox
  lda bq9
  sta bo_oy
  tya
  jsr BossPose
  ; the post
  lda bqc
  clc
  adc #ST_MK
  jsr BossPose
  ; the ring of sparks: r 12, 10, 8 as u grows, turning, 'l' when on
  ldy #ST_RG
  lda bqa
  cmp #64
  bcc :+
  ldy #ST_RG+2
  cmp #192
  bcc :+
  ldy #ST_RG+4
: tya
  ora bqc
  jsr BossPose
  ; the cart's outline in it ("at this pace you will be here"), while on, or always before u 0.7
  lda bqc
  bne :+
  lda bqa
  cmp #180
  bcs :++
: lda #ST_GC
  jsr BossPose
: jmp @col
@dots:
  ; the charge's dots from the cloud down to the spot: every 6 lines from y + 44 to sy − 6, a third of them (crawling
  ; down), at x + (sx − x)(yy − y) / (sy − y); '5', 'l' once u > 0.6
  lda bq9
  sec
  sbc bq7
  sta bqd                    ; sy − y
  cmp #51
  bcs @j8
  jmp @nd
@j8:
  cmp #256
  bcc @j9
  jmp @nd
@j9:
  ; the step across for 6 down (×16): (sx − x) × 96 / (sy − y)
  lda bq8
  sec
  sbc bq6
  php
  bpl :+
  eor #$FFFF
  inc a
: cmp #600
  bcc :+
  plp
  jmp @nd
: asl
  asl
  asl
  asl
  asl
  sta t0
  asl
  adc t0                     ; × 96
  ldx bqd
  jsr Div8
  plp
  bpl :+
  eor #$FFFF
  inc a
: sta bqe                    ; dx per row (×16)
  asl                        ; at yy = y + 44: (sx − x) × 44 / (sy − y) = 7.33 rows
  asl
  asl
  sec
  sbc bqe
  sta t0                     ; × 7 …
  lda bqe
  ldy #85                    ; … + 0.33
  jsr MulF2
  clc
  adc t0
  sta bqf                    ; the offset (×16)
  lda bq7
  clc
  adc #44
  sta bqg                    ; yy
  ldy #ST_CD
  lda bqa
  cmp #154
  bcc :+
  iny
: sty bqh
  ; ((yy >> 1) + (f >> 1)) % 3 = 0 (yy in the browser's lines: − OBJ_TOP): yy goes by 6, so it is the same for every
  ; dot (they blink together, as in the browser): once
  lda bqg
  sec
  sbc #OBJ_TOP
  lsr
  sta t0
  lda frame
  lsr
  clc
  adc t0
  ldx #3
  jsr Div8
  cpx #0
  beq @dl
  lda bqh                    ; (off: its piece kept)
  jmp BossTouch
@dl: lda bqg
  clc
  adc #6
  cmp bq9
  bcs @nd
  lda bqf
  jsr BAsr4
  clc
  adc bq6
  sta bo_ox
  lda bqg
  sta bo_oy
  lda bqh
  jsr BossPose
: lda bqf
  clc
  adc bqe
  sta bqf
  lda bqg
  clc
  adc #6
  sta bqg
  bra @dl
@nd: rts
@col:
  ; the column the bolt will fill, from the cloud's underside (y + 40) to the rail: 16-line rows, the last one up to
  ; end on the rail (by 4s, its dither in step); its strength: u under 0.45, to 0.75, beyond (on: brighter)
  ldy #ST_CL
  lda bqa
  cmp #115
  bcc :+
  iny
  cmp #192
  bcc :+
  iny
  lda bqc
  beq :+
  iny
: sty bqd
  lda bq8
  sta bo_ox
  lda bq7
  clc
  adc #40
  sta bqe                    ; top
  cmp bq9                    ; (none if the rail is above it)
  bcc :+
  rts
: lda bq9
  sta bqf                    ; the rows' bottom
  lda #3
  sta bqg
@cr: lda bqf
  sec
  sbc #16
  cmp bqe
  bmi @last
  sta bo_oy
  lda bqd
  jsr BossPose
  lda bqf
  sec
  sbc #16
  sta bqf
  dec bqg
  bne @cr
  rts
@last:
  ; the top one up to the cloud's underside, by 4s from the row below (the dither in step)
  lda bqf
  sec
  sbc bqe
  beq @r
  eor #$FFFF
  sec
  adc #16
  and #$FFFC
  clc
  adc bqf
  sec
  sbc #16
  sta bo_oy
  lda bqd
  jmp BossPose
@r: rts

; BoltDraw: X = the strike, bq8 / bq9 its spot. The bolt from the cloud's underside (x, y + 40) to it in 8-line steps,
; each across toward the spot with jags ((yy × 7 + f × 3) % 11 − 5, f its first frame), hot for its first 4 frames;
; forks from every third step, the burst at the spot and its ring of sparks spreading
BoltDraw:
  .a16
  .i16
  stz bqh                    ; 0 hot
  lda sk_b,x
  cmp #6
  bcs :+
  inc bqh
: lda sk_T,x
  asl
  adc sk_T,x
  sta bqg                    ; f × 3
  lda bq9
  sec
  sbc bq7
  sec
  sbc #40
  sta bqd                    ; sy − by
  bpl @j10
  jmp @burst
@j10:
  bne @j11
  jmp @burst
@j11:
  cmp #256
  bcc @j12
  jmp @burst
@j12:
  lda bq6
  sta bqe                    ; bx
  lda bq7
  clc
  adc #40
  sta bqf                    ; yy
  stz bqc                    ; the step's number
@st:
  ; nx = sx + (x − sx)(1 − (yy + 8 − by) / (sy − by)) + jag
  lda bqf
  clc
  adc #8
  sta t1
  cmp bq9
  bcc :+
  lda bq9                    ; (the last step: to the spot, no jag)
  sta t1
  lda bq8
  jmp @nx
: lda bq9
  sec
  sbc t1                     ; (sy − yy − 8) / (sy − by) × (x − sx)
  xba
  and #$FF00
  ldx bqd
  jsr Div8
  sta t2                     ; × 256
  lda bq6
  sec
  sbc bq8
  php
  bpl :+
  eor #$FFFF
  inc a
: sta t3
  A8
  sta WRMPYA
  lda t2
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYL
  xba
  and #$FF
  sta t4
  A8
  lda t3+1
  sta WRMPYA
  lda t2
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYL
  clc
  adc t4
  plp
  bpl :+
  eor #$FFFF
  inc a
: clc
  adc bq8
  sta t5
  ; + ((yy × 7 + f × 3) % 11) − 5 (yy in the browser's lines)
  lda bqf
  sec
  sbc #OBJ_TOP
  asl
  asl
  asl
  sec
  sbc bqf
  clc
  adc #OBJ_TOP
  clc
  adc bqg
  and #$3FFF
  ldx #11
  jsr Div8
  txa
  sec
  sbc #5
  clc
  adc t5
@nx: sta t5                  ; nx
  ; the step's picture: dx = nx − bx (−20 … 20 by 4)
  sec
  sbc bqe
  bpl :+
  cmp #.loword(-20)
  bcs :++
  lda #.loword(-20)
  bra :++
: cmp #21
  bcc :+
  lda #20
: clc
  adc #22
  lsr
  lsr
  sta t0
  lda bqh
  beq :+
  lda #11
: clc
  adc t0
  adc #ST_BS
  tay
  lda bqe
  sta bo_ox
  lda bqf
  sta bo_oy
  lda t5
  pha
  tya
  jsr BossPose
  ; a fork from every third step (2, 5, …), not the last: away by (step + x) & 1
  lda bqc
  cmp #2
  bcc @nf
  ldx #3
  jsr Div8
  cpx #2
  bne @nf
  lda t1
  cmp bq9
  bcs @nf
  ldx bqb
  lda sk_x,x
  clc
  adc bqc
  and #1
  sta t0
  lda bqh
  asl
  ora t0
  clc
  adc #ST_BF
  jsr BossPose
@nf: pla
  sta bqe
  inc bqc
  lda bqf
  clc
  adc #8
  sta bqf
  cmp bq9
  bcs @burst
  jmp @st
@burst:
  ; the burst where it hits
  lda bq8
  sta bo_ox
  lda bq9
  sta bo_oy
  lda bqh
  clc
  adc #ST_BI
  jsr BossPose
  ; its ring: 10 sparks on r × (cos, 0.6 sin) about (sx, sy − 3), r = 10 + (10 − bolt) × 2
  ldx bqb
  lda #10
  sec
  sbc sk_b,x
  asl
  adc #10
  sta bqc
  ldy #0
@k: phy
  tyx
  lda f:BK_C,x
  ldy bqc
  jsr MulF2
  clc
  adc bq8
  sta bo_ox
  lda f:BK_S,x
  ldy bqc
  jsr MulF2
  clc
  adc bq9
  sec
  sbc #3
  sta bo_oy
  pla
  pha
  and #2
  lsr
  clc
  adc #ST_BK                 ; (i & 1: 'l')
  jsr BossPose
  ply
  iny
  iny
  cpy #20
  bne @k
  rts
