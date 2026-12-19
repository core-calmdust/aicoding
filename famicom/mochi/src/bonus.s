; PETTANTAN! (Famicom) — the bonus stage between rounds: MOCHI BOUNCE (the arcade's startBonus / stepBonus /
; bonusMove / endBonus / drawBonus in bitbox/games/mochi/game.js). Tsukimi bounces on three huge mochi cushions over
; bowls of zenzai: pressing A as she sinks in sends her one step higher (4 steps), DOWN or a late press one lower.
; Dango float in rows above (100 each, 10000 for all of them); falling into the zenzai or the clock ends it.
; The screen is split (VRC6 scanline IRQ) at the black row above the cushions: below it R0-R2 show each cushion's
; depth (13 banks, d = -4..8) and R3 the bowls' bubbling (4 phases). The code lives in bank 4; the bank-0 helpers
; (score, effects, eaten dango, boxes) are reached through call0.
BN_TOP   = 196
BN_G     = 38             ; gravity 0.15 (8.8)
BN_VMAX  = 5              ; px / frame
BN_AX    = 31             ; steering 0.12
BN_VXMAX = 384            ; 1.5
BN_SPLIT = 47             ; IRQ latch: 256 - (IRQ_LEAD + 188): mid of the black row above the cushions
BN_ND    = BON_ND
BN_NDROP = 6

.segment "WRAM"
bn_ph:    .res 1          ; 0 intro, 1 play, 2 end
bn_tt:    .res 2          ; frames in this phase
bn_sec:   .res 1          ; seconds left (shown)
bn_fr:    .res 1          ; (frames left - 1) mod 60
bn_tlo:   .res 1          ; frames left (16 bit)
bn_thi:   .res 1
bn_n:     .res 1
bn_got:   .res MAXDANGO
bn_lv:    .res 1
bn_ac:    .res 1          ; frames since A was pressed (255 = long ago)
bn_sink:  .res 1
bn_on:    .res 1          ; the cushion she is on ($FF none)
bn_res:   .res 1          ; 0 perfect, 1 splash, 2 time
bn_pdl:   .res 3          ; cushion depth (8.8, signed)
bn_pdh:   .res 3
bn_pvl:   .res 3          ; cushion speed
bn_pvh:   .res 3
bn_pz:    .res 1          ; paused
bn_pk:    .res 1          ; NICE! / MAX! pop: 0 none, 1 NICE!, 2 MAX!
bn_pt:    .res 1
bn_px:    .res 1
bn_py:    .res 1
bn_dt:    .res 1          ; splash drops: frames left
bn_dxl:   .res BN_NDROP
bn_dxh:   .res BN_NDROP
bn_dyl:   .res BN_NDROP
bn_dyh:   .res BN_NDROP
bn_dvx:   .res BN_NDROP   ; signed 1/64 px
bn_dvyl:  .res BN_NDROP
bn_dvyh:  .res BN_NDROP
bn_shown: .res 4          ; HUD: bounce step, dango count, seconds, seconds blink
bn_scr:   .res 64         ; the end box's script (built here)
bn_inc:   .res 2          ; from round 2 the rows of dango sway (bn_sway): the phase's step a frame (0: still)
bn_swp:   .res 2          ; the phase (its high byte: 256 steps a swing)
bn_off:   .res 5          ; each row's offset now (px, signed; BON_NROW rows)
.assert BON_NROW = 5, error, "bn_off: one byte a row"
fa_a:     .res 1
bn_i:     .res 1

.segment "FIXED"
; call0: jsr far_ptr in bank 0 with A, X and Y passed through; back to the caller's bank (A kept)
call0:
  sta fa_a
  lda bank8
  pha
  lda #0
  jsr set_bank8
  lda fa_a
  jsr @go
  sta fa_a
  pla
  jsr set_bank8
  lda fa_a
  rts
@go:
  jmp (far_ptr)
; boxes of the bonus stage (read by box_tick in bank 0, so here in the fixed bank)
bx_bintro: .byte 7, 2, 28, 12
  .byte 1, 9, 11
  TX "BONUS STAGE"
  .byte 3, 8, 12
  TX "MOCHI BOUNCE"
  .byte 5, 5, 17
  TX "TAKE EVERY DANGO!"
  .byte 7, 3, 22
  TX "PRESS A AS YOU SINK IN"
  .byte 8, 6, 16
  TX "TO BOUNCE HIGHER"
  .byte 10, 1, 25
  TX "ZENZAI OR TIME UP ENDS IT"
  .byte $FF
bn_w_perfect: TX "PERFECT!"
bn_w_splash:  TX " SPLASH!"
bn_w_time:    TX " TIME UP"
bn_w_dango:   TX " DANGO X 100 = "
bn_w_pbonus:  TX "PERFECT BONUS 10000"

.macro G0 r
  lda #<r
  sta far_ptr
  lda #>r
  sta far_ptr+1
.endmacro

.segment "BONUS"
ms_b_py: .byte 16
  .byte 0, 0, $01, $00
  .byte 8, 0, $03, $00
  .byte $80
; sink depth per frame (8.8): sin(k / 9 * pi) * 8, k = 1..9
bn_sinkl: .byte <702, <1316, <1774, <2017, <2017, <1774, <1316, <702, 0
bn_sinkh: .byte >702, >1316, >1774, >2017, >2017, >1774, >1316, >702, 0
bn_bncl:  .byte <1024, <1331, <1587, <1792       ; launch speed per step: 4.0 5.2 6.2 7.0
bn_bnch:  .byte >1024, >1331, >1587, >1792
; splash drops: speeds (x in 1/64 px, y 8.8) fanned out over the soup
bn_svx:   .byte 89, $100-50, 58, $100-99, 25, $100-20
bn_svyl:  .byte <(-600), <(-760), <(-680), <(-560), <(-840), <(-700)
bn_svyh:  .byte >(-600), >(-760), >(-680), >(-560), >(-840), >(-700)

; ---------------- entering ----------------
bonus_enter:
  jsr ppu_off
  lda ppu_ctrl            ; (after the torn contract: its shake may have left the nametable base at $2400)
  and #%11111110
  sta ppu_ctrl
  lda #0
  sta irq_on
  jsr oam_clear
  lda #29
  jsr set_bankC
  ; the dango cells (for bg_eat)
  ldx #BN_ND-1
: lda bon_dx,x
  sec
  sbc #4
  lsr
  lsr
  lsr
  sta dg_c,x
  lda bon_dy,x
  lsr
  lsr
  lsr
  sta dg_r,x
  lda #0
  sta bn_got,x
  dex
  bpl :-
  lda #5
  jsr stage_bg
  lda #CHR_RB
  sta chr_bank+6
  ; from round 2 the rows sway (round 5 on: the fastest): still, at their places, until the intro is over
  ldx g_round
  cpx #BON_NINC
  bcc :+
  ldx #BON_NINC - 1
: lda bon_incl,x
  sta bn_inc
  lda bon_inch,x
  sta bn_inc+1
  lda #0
  sta bn_swp
  sta bn_swp+1
  ldx #BON_NROW - 1
: sta bn_off,x
  dex
  bpl :-
  lda bn_inc
  ora bn_inc+1
  beq :++
  ; a row scrolled sideways shows the second nametable ($2400) past its edge: night (tile 0, palette 0). Vertical
  ; mirroring now (the NMI sets it only with rendering on: the play screen's horizontal one made $2400 the first)
  lda #$A0
  sta VRC_CTRL
  lda ppu_ctrl
  and #%11111011
  sta PPUCTRL
  lda #$24
  sta PPUADDR
  lda #0
  sta PPUADDR
  tax
  ldy #4
: sta PPUDATA
  inx
  bne :-
  dey
  bne :-
:
  ; state
  ldx #2
: lda #0
  sta bn_pdl,x
  sta bn_pdh,x
  sta bn_pvl,x
  sta bn_pvh,x
  dex
  bpl :-
  ldx #NFX-1
: lda #0
  sta fx_t,x
  dex
  bpl :-
  ldx #NPOP-1
: lda #0
  sta pop_t,x
  dex
  bpl :-
  lda #0
  sta bn_ph
  sta bn_tt
  sta bn_tt+1
  sta bn_n
  sta bn_lv
  sta bn_sink
  sta bn_pz
  sta bn_pk
  sta bn_dt
  sta p_x
  sta p_y
  sta p_vx
  sta p_vx+1
  sta p_vy
  sta p_vy+1
  GF_ZERO
  sta hud_dirty
  lda #$ff
  sta bn_ac
  sta bn_shown
  sta bn_shown+1
  sta bn_shown+2
  sta bn_shown+3
  lda #1
  sta bn_on
  sta p_st                ; 1 = sinking into a cushion
  sta p_face
  lda #128
  sta p_x+1
  lda #BN_TOP
  sta p_y+1
  ; the clock: 24 s (EASY 36 s)
  ldx #<1440
  ldy #>1440
  lda #24
  sta bn_sec
  lda g_gm
  bne :+
  ldx #<2160
  ldy #>2160
  lda #36
  sta bn_sec
: stx bn_tlo
  sty bn_thi
  lda #59
  sta bn_fr
  ; the split (from round 2: the list of splits, one per swaying row, bn_list)
  lda #BN_SPLIT
  sta irq_latch
  lda #1
  sta irq_on
  lda bn_inc
  ora bn_inc+1
  beq :+
  jsr bn_list_init
:
  lda #M_BONUS
  sta g_mode
  jsr mus_stop
  lda #MUS_START
  jsr mus_play
  ; score and lives, straight to the PPU (rendering is off)
  jsr bn_hud_full
  jsr bn_draw
  jmp ppu_on

; ---------------- a frame ----------------
bonus_step:
  lda irq_on              ; (first: this frame's splits are still to come)
  cmp #IRQ_LIST
  bne :+
  jsr bn_list
: GF_INC
  inc bn_tt
  bne :+
  inc bn_tt+1
: lda bn_pz
  beq @run
  ; paused: START goes on
  lda pad_new
  and #BTN_ST
  beq :+
  lda #0
  sta bn_pz
  G0 box_close
  jsr call0
  jsr mus_resume
: rts
@run:
  jsr bn_sway
  ; the cushions spring back on their own unless she is pressing one down
  ldx #2
@pads:
  lda p_st
  beq :+
  cpx bn_on
  beq @pn
: jsr bn_pad_step
@pn:
  dex
  bpl @pads
  lda bn_ph
  bne @n0
  ; ---- the intro
  lda bn_tt
  cmp #1
  bne :+
  lda #<bx_bintro
  ldx #>bx_bintro
  sta t0
  G0 box_open
  lda t0
  jsr call0
: lda bn_tt
  cmp #150
  bne :+
  lda #MUS_BONUS
  jsr mus_play
: lda bn_tt
  cmp #156
  bne :+
  G0 box_close
  jsr call0
: lda bn_tt
  cmp #171
  bcc @fx
  lda #1
  sta bn_ph
  lda #0
  sta bn_tt
  sta bn_tt+1
  sta bn_sink
  lda p_x+1
  jsr bn_pad_at
  sta bn_on
@fx:
  G0 fx_step
  jmp call0
@n0:
  cmp #2
  bne @play
  ; ---- the end
  lda bn_res
  cmp #1
  bne :+
  lda p_y                 ; into the soup: a quarter px a frame
  clc
  adc #64
  sta p_y
  bcc @e1
  inc p_y+1
  jmp @e1
: lda p_st
  bne @e1
  lda #0
  jsr bn_move
@e1:
  jsr bn_drops
  lda bn_tt+1
  beq :+
  lda bn_tt
  cmp #5
  bcs @leave
  bcc @fx
: lda bn_tt
  cmp #20
  bne :+
  jsr bn_end_box
: lda bn_tt
  cmp #91
  bcc @fx
  lda pad_new
  and #BTN_A|BTN_ST
  bne @leave
  jmp @fx
@leave:
  jmp bn_leave
@play:
  ; ---- play: START pauses
  lda pad_new
  and #BTN_ST
  beq :+
  lda #1
  sta bn_pz
  lda #BAN_PAUSE
  sta t0
  G0 banner_show
  lda t0
  jsr call0
  jsr mus_pause
  lda #SFX_PAUSE
  jmp sfx
: inc bn_ac
  bne :+
  dec bn_ac
: lda pad_new
  and #BTN_A
  beq :+
  lda #0
  sta bn_ac
: lda #1
  jsr bn_move
  lda bn_ph
  cmp #1
  beq :+
  rts
: jsr bn_take
  G0 fx_step
  jsr call0
  lda bn_n
  cmp #BN_ND
  bne :+
  lda #0
  jmp bn_end
: ; the clock
  lda bn_tlo
  bne :+
  dec bn_thi
: dec bn_tlo
  lda bn_fr
  bne @fdec
  lda #59
  sta bn_fr
  dec bn_sec
  jmp :+
@fdec:
  dec bn_fr
  jmp @tdone
: ; a whole second gone: in the last five, a tick
  lda bn_tlo
  ora bn_thi
  bne :+
  lda #2
  jmp bn_end
: lda bn_sec
  cmp #6
  bcs @tdone
  lda #SFX_TICK
  jsr sfx
@tdone:
  rts

; bn_end: A = result (0 perfect, 1 splash, 2 time up)
bn_end:
  sta bn_res
  lda #2
  sta bn_ph
  lda #0
  sta bn_tt
  sta bn_tt+1
  jsr mus_stop
  lda bn_res
  bne @np
  lda #MUS_CLEAR
  jsr mus_play
  lda #<10000
  sta sc_add
  lda #>10000
  sta sc_add+1
  G0 score_add
  jmp call0
@np:
  cmp #1
  bne @nm
  lda #SFX_DIE
  jsr sfx
  ; the splash
  ldx #BN_NDROP-1
: lda #0
  sta bn_dxl,x
  sta bn_dyl,x
  lda p_x+1
  sta bn_dxh,x
  lda #204
  sta bn_dyh,x
  lda bn_svx,x
  sta bn_dvx,x
  lda bn_svyl,x
  sta bn_dvyl,x
  lda bn_svyh,x
  sta bn_dvyh,x
  dex
  bpl :-
  lda #30
  sta bn_dt
  rts
@nm:
  lda #MUS_MISS
  jmp mus_play

; the end box: the result, the dango taken x 100, the perfect bonus
bn_end_box:
  ldx #0
  lda #11
  sta bn_scr,x            ; row (screen), column, width, height
  lda #4
  sta bn_scr+1
  lda #24
  sta bn_scr+2
  lda #6
  sta bn_scr+3
  lda #0                  ; line 1: the result
  sta bn_scr+4
  lda #8
  sta bn_scr+5
  lda #8
  sta bn_scr+6
  ldy bn_res
  lda bn_wlo,y
  sta ptr
  lda bn_whi,y
  sta ptr+1
  ldx #7
  ldy #7
: lda (ptr),y
  sta bn_scr+7,x
  dex
  dey
  bpl :-
  ; line 2: "nn DANGO X 100 = nnnn"
  lda #2
  sta bn_scr+15
  lda #1
  sta bn_scr+16
  lda #21
  sta bn_scr+17
  lda bn_n
  sta sc_add
  lda #0
  sta sc_add+1
  G0 bin_digits
  jsr call0
  lda sc_dig+4
  clc
  adc #TID_D0
  sta bn_scr+18
  lda sc_dig+5
  clc
  adc #TID_D0
  sta bn_scr+19
  lda sc_dig+4            ; a leading zero shows as blank
  bne :+
  lda #0
  sta bn_scr+18
: ldx #14
: lda bn_w_dango,x
  sta bn_scr+20,x
  dex
  bpl :-
  ; n * 100 = the two digits and "00"
  lda bn_scr+18
  sta bn_scr+35
  lda bn_scr+19
  sta bn_scr+36
  lda #TID_D0
  sta bn_scr+37
  sta bn_scr+38
  lda bn_n
  bne :+
  lda #0                  ; 0 dango: "0"
  sta bn_scr+36
  sta bn_scr+37
: lda #39
  ldx bn_res
  bne @end
  ; line 3: PERFECT BONUS 10000
  lda #4
  sta bn_scr+39
  lda #2
  sta bn_scr+40
  lda #19
  sta bn_scr+41
  ldx #18
: lda bn_w_pbonus,x
  sta bn_scr+42,x
  dex
  bpl :-
  lda #61
@end:
  tax
  lda #$FF
  sta bn_scr,x
  lda #<bn_scr
  ldx #>bn_scr
  sta t0
  G0 box_open
  lda t0
  jmp call0
bn_wlo: .byte <bn_w_perfect, <bn_w_splash, <bn_w_time
bn_whi: .byte >bn_w_perfect, >bn_w_splash, >bn_w_time

; after the bonus: EASY ends (THE END), the others go on to the next round
bn_leave:
  jsr box_reset
  lda g_gm
  bne :+
  lda #<fin_enter
  sta far_ptr
  lda #>fin_enter
  sta far_ptr+1
  lda #2
  jmp far_call
: inc g_round
  lda #0
  sta g_stage
  G0 set_spdi
  jsr call0
  lda #MUS_START
  jsr mus_play
  lda #<intro_enter
  sta far_ptr
  lda #>intro_enter
  sta far_ptr+1
  lda #2
  jmp far_call
box_reset:
  lda #0
  sta box_on
  sta box_ph
  sta box_next
  rts

; ---------------- the swaying rows (from round 2) ----------------
; bn_dxnow: X = dango → A = its x now (Y changed)
bn_dxnow:
  ldy bon_dr,x
  lda bon_dx,x
  clc
  adc bn_off,y
  rts
; bn_sway: play: the phase on and each row's offset = (amp * sin + 64) >> 7 (the arcade's BONUS.swayAt); the end:
; back home 2 px a frame before its box comes (the end box and the pause panel are drawn into the rows' nametable)
bn_sway:
  lda bn_inc
  ora bn_inc+1
  beq @x
  lda bn_ph
  cmp #1
  beq @play
  bcc @x
  ldx #BON_NROW - 1
@home:
  lda bn_off,x
  beq @hn
  bmi @hu
  sec
  sbc #2
  bpl @hs
  lda #0
  beq @hs
@hu:
  clc
  adc #2
  bmi @hs
  lda #0
@hs:
  sta bn_off,x
@hn:
  dex
  bpl @home
@x:
  rts
@play:
  lda bn_swp
  clc
  adc bn_inc
  sta bn_swp
  lda bn_swp+1
  adc bn_inc+1
  sta bn_swp+1
  pha
  and #$7f                ; |sin| from the first quarter
  cmp #65
  bcc :+
  sta t0
  lda #128
  sec
  sbc t0
: tay
  lda bon_sin,y
  sta t1
  pla
  and #$80
  sta t2                  ; its sign
  ldx #BON_NROW - 1
@row:
  ldy t1
  lda bon_amp,x
  jsr mul8                ; (keeps X)
  lda bon_adir,x
  eor t2
  bmi @neg
  lda #64                 ; (P + 64) >> 7
  clc
  adc m_p
  sta t3
  lda #0
  adc m_p+1
  asl t3
  rol
  jmp @put
@neg:
  lda #63                 ; -((|P| + 63) >> 7): the same floor as the arcade's
  clc
  adc m_p
  sta t3
  lda #0
  adc m_p+1
  asl t3
  rol
  eor #$ff
  clc
  adc #1
@put:
  sta bn_off,x
  dex
  bpl @row
  rts

; bn_list_init: (rendering off) the splits' lines and latches: per swaying row its first line and the line under it
; (bon_ls / bon_lr, tools/build-chr.py), then the cushions' split (BN_SPLIT's line), whose banks the IRQ puts in
bn_list_init:
  lda #(256 - SPLIT_LEAD) & 255
  sta t0                  ; the previous IRQ's line (the NMI's arming)
  ldx #0
: lda bon_ls,x
  sec
  sbc #1                  ; the IRQ's line: the one above
  sta t2
  lda t0
  sec
  sbc t2
  sta bd_lat,x
  lda t2
  sta t0
  inx
  cpx #BON_NLS
  bne :-
  lda #0
  sta bd_lat,x
  sta bd_lat+1,x
  lda #IRQ_LIST
  sta irq_on
  ; (falls into bn_list)
; bn_list: each split's place as the rows' offsets stand: x = -offset (to its right: the second nametable)
bn_list:
  ldx #BON_NLS - 1
@s:
  lda #0
  sta t1                  ; nametable 0
  ldy bon_lr,x
  bmi @z                  ; (a still part: x 0)
  lda bn_off,y
  cpy #BON_BOXROW         ; the row the boxes cover stays home while one is up
  bne :+
  ldy box_on
  beq :+
  lda #0
: eor #$ff
  clc
  adc #1                  ; x = -offset
  beq @z
  bmi :+
  ldy #0                  ; (offset < 0: x > 0 in the first nametable)
  beq :++
: ldy #4                  ; (offset > 0: the second nametable, x 256 - offset)
: sty t1
@z:
  sta bd_x,x
  lsr
  lsr
  lsr
  sta t3                  ; coarse x
  lda bon_ls,x            ; (the screen shows the nametable from its row 1: scroll y 8)
  clc
  adc scroll_y
  sta bd_y,x
  and #$38
  asl
  asl
  ora t3
  sta bd_lo,x
  lda bd_y,x
  asl
  rol
  rol
  and #3
  ora t1
  sta bd_hi,x
  lda chr_bank+2
  sta bd_r2,x
  lda chr_bank+3
  sta bd_r3,x
  dex
  bpl @s
  rts

; ---------------- one cushion's wobble (X): v += -0.28 d - 0.16 v; d += v ----------------
bn_pad_step:
  stx t9
  lda bn_pdl,x
  sta m_a
  lda bn_pdh,x
  sta m_a+1
  lda #72
  jsr bn_smul             ; t2/t3 = 0.28 d
  lda t2
  sta t4
  lda t3
  sta t5
  ldx t9
  lda bn_pvl,x
  sta m_a
  lda bn_pvh,x
  sta m_a+1
  lda #41
  jsr bn_smul             ; 0.16 v
  ldx t9
  lda bn_pvl,x
  sec
  sbc t4
  sta bn_pvl,x
  lda bn_pvh,x
  sbc t5
  sta bn_pvh,x
  lda bn_pvl,x
  sec
  sbc t2
  sta bn_pvl,x
  lda bn_pvh,x
  sbc t3
  sta bn_pvh,x
  lda bn_pdl,x
  clc
  adc bn_pvl,x
  sta bn_pdl,x
  lda bn_pdh,x
  adc bn_pvh,x
  sta bn_pdh,x
  rts
; bn_smul: m_a (signed 8.8) * A / 256 → t2/t3 (signed); keeps X
bn_smul:
  sta t6
  lda m_a+1
  sta t7                  ; sign
  bpl :+
  lda #0
  sec
  sbc m_a
  sta m_a
  lda #0
  sbc m_a+1
  sta m_a+1
: lda t6
  jsr mulq
  lda m_q
  sta t2
  lda m_q+1
  sta t3
  lda t7
  bpl :+
  lda #0
  sec
  sbc t2
  sta t2
  lda #0
  sbc t3
  sta t3
: rts

; bn_pad_at: A = x (px) → A = the cushion under it, $FF over the bowls (the outer ones reach the walls)
bn_pad_at:
  cmp #54
  bcs :+
  lda #0
  rts
: cmp #107
  bcc @no
  cmp #150
  bcs :+
  lda #1
  rts
: cmp #203
  bcc @no
  lda #2
  rts
@no:
  lda #$ff
  rts

; ---------------- Tsukimi: A = 1 live (the pad steers, the soup ends it), 0 after the end ----------------
bn_move:
  sta t8
  lda p_st
  bne @sink
  jmp @air
@sink:
  inc bn_sink
  ldy bn_sink
  cpy #10
  bcc :+
  ldy #9
: dey
  lda bn_sinkl,y
  sta t0
  lda bn_sinkh,y
  sta t1
  ldx bn_on
  bmi :+
  lda t0
  sta bn_pdl,x
  lda t1
  sta bn_pdh,x
  lda #0
  sta bn_pvl,x
  sta bn_pvh,x
: lda t0
  sta p_y
  lda t1
  clc
  adc #BN_TOP
  sta p_y+1
  lda bn_sink
  cmp #9
  bcs :+
  rts
: ; launch: a press while sinking (or just before) goes one step higher
  lda t8
  beq @bad
  lda #10
  ldx g_gm
  bne :+
  lda #16
: cmp bn_ac
  bcc @bad
  lda bn_lv
  cmp #3
  bcs :+
  inc bn_lv
: lda #SFX_SPRING
  jsr sfx
  lda p_x+1
  ldy p_y+1
  dey
  dey
  dey
  dey
  sta t0
  G0 spark_at
  lda t0
  jsr call0
  lda #1
  ldx bn_lv
  cpx #3
  bne :+
  lda #2
: sta bn_pk
  lda #40
  sta bn_pt
  lda p_x+1
  sta bn_px
  lda p_y+1
  sec
  sbc #18
  sta bn_py
  jmp @go
@bad:
  lda t8
  beq :+
  lda pad
  and #BTN_D
  beq :+
  lda #0
  sta bn_lv
  jmp :++
: lda bn_lv
  beq :+
  dec bn_lv
: lda #SFX_JUMP
  jsr sfx
@go:
  lda #$ff
  sta bn_ac
  lda #0
  sta p_st
  sta p_y
  lda #BN_TOP
  sta p_y+1
  ldx bn_lv
  lda #0
  sec
  sbc bn_bncl,x
  sta p_vy
  lda #0
  sbc bn_bnch,x
  sta p_vy+1
  ldx bn_on
  bmi :+
  lda #<(-640)            ; the cushion springs up behind her
  sta bn_pvl,x
  lda #>(-640)
  sta bn_pvh,x
: lda p_x+1
  ldy #BN_TOP
  sta t0
  G0 puff_at
  lda t0
  jmp call0
@air:
  ; steering with momentum
  lda t8
  beq @nodir
  lda pad
  and #BTN_L|BTN_R
  beq @nodir
  and #BTN_R
  beq @left
  lda #1
  sta p_face
  lda p_vx
  clc
  adc #BN_AX
  sta p_vx
  lda p_vx+1
  adc #0
  sta p_vx+1
  bmi @vxok
  lda p_vx
  cmp #<BN_VXMAX
  lda p_vx+1
  sbc #>BN_VXMAX
  bcc @vxok
  lda #<BN_VXMAX
  sta p_vx
  lda #>BN_VXMAX
  sta p_vx+1
  jmp @vxok
@left:
  lda #$ff
  sta p_face
  lda p_vx
  sec
  sbc #BN_AX
  sta p_vx
  lda p_vx+1
  sbc #0
  sta p_vx+1
  bpl @vxok
  lda p_vx
  cmp #<(-BN_VXMAX)
  lda p_vx+1
  sbc #>(-BN_VXMAX)
  bcs @vxok
  lda #<(-BN_VXMAX)
  sta p_vx
  lda #>(-BN_VXMAX)
  sta p_vx+1
  jmp @vxok
@nodir:                   ; vx *= 0.96
  lda p_vx
  sta m_a
  lda p_vx+1
  sta m_a+1
  lda #10
  jsr bn_smul
  lda p_vx
  sec
  sbc t2
  sta p_vx
  lda p_vx+1
  sbc t3
  sta p_vx+1
@vxok:
  lda p_x
  clc
  adc p_vx
  sta p_x
  lda p_x+1
  adc p_vx+1
  sta p_x+1
  ; the walls (x 6..250) send her back at half speed
  cmp #6
  bcs :+
  lda #6
  sta p_x+1
  lda #0
  sta p_x
  lda p_vx+1
  bpl @half
  jsr bn_negvx
  jmp @half
: cmp #250
  bcc @walls
  lda #250
  sta p_x+1
  lda #0
  sta p_x
  lda p_vx+1
  bmi @half
  jsr bn_negvx
@half:
  lda p_vx+1
  cmp #$80
  ror p_vx+1
  ror p_vx
@walls:
  ; fall (was she above the cushions' top?)
  lda #0
  sta t9
  lda p_y+1
  cmp #BN_TOP
  bcc :+
  bne :++
  lda p_y
  bne :++
: inc t9                  ; above (or level)
: lda p_vy
  clc
  adc #BN_G
  sta p_vy
  lda p_vy+1
  adc #0
  sta p_vy+1
  bmi :+
  cmp #BN_VMAX
  bcc :+
  lda #BN_VMAX
  sta p_vy+1
  lda #0
  sta p_vy
: lda p_y
  clc
  adc p_vy
  sta p_y
  lda p_y+1
  adc p_vy+1
  sta p_y+1
  ; coming down through the top over a cushion: sink in
  lda p_vy+1
  bmi @nl
  ora p_vy
  beq @nl
  lda t9
  beq @nl
  lda p_y+1
  cmp #BN_TOP
  bcc @nl
  lda p_x+1
  jsr bn_pad_at
  cmp #$ff
  beq @nl
  sta bn_on
  lda #1
  sta p_st
  lda #0
  sta bn_sink
  sta p_y
  lda #BN_TOP
  sta p_y+1
  ; vx *= 0.6
  lda p_vx
  sta m_a
  lda p_vx+1
  sta m_a+1
  lda #154
  jsr bn_smul
  lda t2
  sta p_vx
  lda t3
  sta p_vx+1
  lda #SFX_LAND
  jmp sfx
@nl:
  lda t8
  beq @r
  lda p_y+1
  cmp #207
  bcs @soup
  cmp #206
  bne @r
  lda p_y
  beq @r
@soup:
  lda #1
  jmp bn_end
@r:
  rts
bn_negvx:
  lda #0
  sec
  sbc p_vx
  sta p_vx
  lda #0
  sbc p_vx+1
  sta p_vx+1
  rts

; ---------------- the dango she touches ----------------
bn_take:
  ldx #BN_ND-1
@d:
  lda bn_got,x
  bne @n
  ; |P.x - d.x| <= 9 (d.x as it sways)
  jsr bn_dxnow
  sta t5
  lda p_x+1
  sec
  sbc t5
  bcs :+
  eor #$ff
  adc #1
: cmp #10
  bcs @n
  ; P.y - 14 <= d.y  and  P.y >= d.y - 14
  lda p_y+1
  sec
  sbc #14
  bcc :+
  cmp bon_dy,x
  beq :+
  bcs @n
: lda bon_dy,x
  sec
  sbc #14
  cmp p_y+1
  beq :+
  bcs @n
: jsr bn_eat
@n:
  dex
  bpl @d
  rts
bn_eat:                   ; X = dango
  lda #1
  sta bn_got,x
  inc bn_n
  stx bn_i
  lda bn_n
  sec
  sbc #1
: cmp #12
  bcc :+
  sbc #12
  jmp :-
: clc
  adc #SFX_DANGO0
  jsr sfx
  ldx bn_i
  G0 bg_eat
  jsr call0
  ; 100 and a sparkle (every tenth in yellow)
  ldx bn_i
  lda #POP_100
  sta sc_pop
  jsr bn_dxnow
  sta sc_x
  lda bon_dy,x
  sec
  sbc #16
  sta sc_y
  lda bn_n
: cmp #10
  bcc :+
  sbc #10
  jmp :-
: tay
  lda #PAL_PINK
  cpy #0
  bne :+
  lda #PAL_YEL
: sta sc_pal
  G0 score_pop
  jsr call0
  ldx bn_i
  lda bon_dy,x
  sec
  sbc #7
  tay
  jsr bn_dxnow
  sta t0
  G0 spark_at
  lda t0
  jsr call0
  ldx bn_i
  rts

; ---------------- the splash drops ----------------
bn_drops:
  lda bn_dt
  bne :+
  rts
: dec bn_dt
  ldx #BN_NDROP-1
@d:
  ; x += vx / 64
  lda bn_dvx,x
  sta t0
  lda #0
  ldy t0
  bpl :+
  lda #$ff
: sta t1
  asl t0
  rol t1
  asl t0
  rol t1                  ; t1:t0 = vx * 4 (8.8)
  lda bn_dxl,x
  clc
  adc t0
  sta bn_dxl,x
  lda bn_dxh,x
  adc t1
  sta bn_dxh,x
  ; y += vy, vy += 0.04
  lda bn_dyl,x
  clc
  adc bn_dvyl,x
  sta bn_dyl,x
  lda bn_dyh,x
  adc bn_dvyh,x
  sta bn_dyh,x
  lda bn_dvyl,x
  clc
  adc #10
  sta bn_dvyl,x
  bcc :+
  inc bn_dvyh,x
: dex
  bpl @d
  rts

; ---------------- end of a frame: sprites, banks, HUD, the box ----------------
bonus_end:
  jsr bn_draw
  jsr bn_hud
  G0 box_tick
  jmp call0

bn_draw:
  lda #0
  sta oam_i
  sta ms_pri
  sta ms_flip
  ; Tsukimi (gone into the soup a while after the splash)
  lda bn_ph
  cmp #2
  bne @show
  lda bn_res
  cmp #1
  bne @show
  lda #$20                ; behind the bowl
  sta ms_pri
  lda bn_tt+1
  bne @nopy
  lda bn_tt
  cmp #31
  bcs @nopy
  ldx #PYF_OUCH
  jmp @py
@show:
  ldx #PYF_STAND
  lda bn_ph
  beq @py
  cmp #2
  bne @mv
  lda bn_res
  bne @mv
  lda bn_tt               ; perfect: cheering
  and #16
  beq @py
  ldx #PYF_CHEER
  jmp @py
@mv:
  lda p_st
  beq @airf
  ldx #PYF_FALL
  lda bn_sink
  cmp #5
  bcc @py
  ldx #PYF_STAND
  jmp @py
@airf:
  ldx #PYF_CHEER
  lda p_vy+1
  bpl :+
  cmp #$ff                ; vy < -1
  beq @py
  ldx #PYF_JUMP
  jmp @py
: beq @py                 ; vy < 1
  ldx #PYF_FALL
@py:
  txa
  clc
  adc #CHR_PY
  sta chr_bank+4
  lda #$ff
  sta ms_pal
  lda p_face
  bpl :+
  lda #$40
  sta ms_flip
: lda #<ms_b_py
  sta ptr
  lda #>ms_b_py
  sta ptr+1
  lda p_x+1
  sec
  sbc #8
  sta ms_x
  lda p_y+1
  sec
  sbc #16
  sta ms_y
  lda #0
  sta ms_y+1
  jsr draw_meta
@nopy:
  lda #0
  sta ms_pri
  sta ms_flip
  ; NICE! / MAX!
  lda bn_pk
  beq @np
  dec bn_pt
  bne :+
  lda #0
  sta bn_pk
  beq @np
: lda bn_pt
  cmp #30
  bcc :+
  and #1
  bne :+
  dec bn_py
: ldy #<ms_b_nice
  ldx #>ms_b_nice
  lda #12
  sta t0
  lda bn_pk
  cmp #1
  beq :+
  ldy #<ms_b_max
  ldx #>ms_b_max
  lda #8
  sta t0
: sty ptr
  stx ptr+1
  lda #$ff
  sta ms_pal
  lda bn_px
  sec
  sbc t0
  sta ms_x
  lda bn_py
  sec
  sbc #12
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  jsr draw_meta
@np:
  ; sparkles, dust and the 100s
  G0 draw_fx
  jsr call0
  ; the splash
  lda bn_dt
  beq @nd
  ldx #BN_NDROP-1
: stx t9
  lda #<ms_b_drop
  sta ptr
  lda #>ms_b_drop
  sta ptr+1
  lda #$ff
  sta ms_pal
  lda bn_dxh,x
  sec
  sbc #4
  sta ms_x
  lda bn_dyh,x
  sec
  sbc #7
  sta ms_y
  lda #0
  sta ms_y+1
  jsr draw_meta
  ldx t9
  dex
  bpl :-
@nd:
  ; steam over the two bowls: two wisps each, rising and fading
  lda #$ff
  sta ms_pal
  ldx #3
@st:
  stx t9
  txa                     ; every other frame: steam is thin
  eor g_frame
  and #1
  bne @stn
  ; y = 186 - ((frame / 2 + k * 20 + bowl * 7) mod 40)
  lda g_frame
  lsr
  sta t0
  txa
  and #1
  beq :+
  lda #20
: clc
  adc t0
  sta t0
  txa
  and #2
  beq :+
  lda #7
: clc
  adc t0
: cmp #40
  bcc :+
  sbc #40
  jmp :-
: sta t1                  ; 0..39: how far up
  lda #186
  sec
  sbc t1
  sta ms_y
  lda #0
  sta ms_y+1
  ; frame by height: thick, thinner, fading
  ldy #0
  lda t1
  cmp #14
  bcc :+
  iny
  cmp #28
  bcc :+
  iny
: lda bn_stl,y
  sta ptr
  lda bn_sth,y
  sta ptr+1
  lda t9
  and #2
  beq :+
  lda #96
: clc
  adc #73
  sta t0
  lda t9
  and #1
  beq :+
  lda #10
: clc
  adc t0
  sta ms_x
  jsr draw_meta
@stn:
  ldx t9
  dex
  bpl @st
  jsr oam_clear_rest
  ; the banks: dango bob (R2), the bonus font (R3); below the split each cushion's depth and the bowls
  lda g_frame
  sta m_a
  lda g_frame+1
  sta m_a+1
  lda #11
  jsr div16_8
  lda m_a
  and #7
  tay
  lda bg_tab+2,y
  sta chr_bank+2
  lda bg_tab+10
  sta chr_bank+3
  ldx #2
@pb:
  ; drawn depth: round(d) clamped to -4..8
  lda bn_pdl,x
  clc
  adc #$80
  lda bn_pdh,x
  adc #0
  bpl :+
  cmp #$fc
  bcs :++
  lda #$fc
  bne :++
: cmp #9
  bcc :+
  lda #8
: clc
  adc #4
  tay
  lda bon_pbank,y
  cpx #0
  bne :+
  lda bon_pbank0,y
: sta irq_bank,x
  dex
  bpl @pb
  lda g_frame
  lsr
  lsr
  lsr
  and #3
  tay
  lda bon_bowl,y
  sta irq_bank+3
  rts
bn_stl: .byte <ms_b_steam0, <ms_b_steam1, <ms_b_steam2
bn_sth: .byte >ms_b_steam0, >ms_b_steam1, >ms_b_steam2

; ---------------- the HUD (score, lives, bounce steps, dango, clock) ----------------
bn_hud_full:              ; rendering off: everything now
  lda #HUD_SCORE|HUD_LIVES
  sta hud_dirty
  ldx #6
: txa
  pha
  jsr bn_hud
  jsr vb_flush
  pla
  tax
  dex
  bne :-
  rts
bn_hud:
  lda hud_dirty
  and #HUD_SCORE
  beq @ns
  lda #$20
  sta ptr+1
  lda #$61
  sta ptr
  lda #6
  ldy #0
  jsr vb_open
  ldy #0
: lda score_d,y
  clc
  adc #TID_D0
  sta vbuf,x
  inx
  iny
  cpy #6
  bne :-
  lda hud_dirty
  and #<~HUD_SCORE
  sta hud_dirty
  rts
@ns:
  lda hud_dirty
  and #HUD_LIVES
  beq @nl
  lda #$20
  sta ptr+1
  lda #$45
  sta ptr
  lda #6
  ldy #0
  jsr vb_open
  ldy #0
: lda #0
  iny
  cpy lives
  bcs :+
  lda #TID_LIFE
: sta vbuf,x
  inx
  cpy #6
  bne :--
  lda #0
  sta hud_dirty
  rts
@nl:
  lda #0
  sta hud_dirty
  ; the bounce steps
  lda bn_lv
  cmp bn_shown
  beq @nb
  sta bn_shown
  lda #$20
  sta ptr+1
  lda #$68
  sta ptr
  lda #4
  ldy #0
  jsr vb_open
  ldy #0
: lda #TID_METER+4         ; the bars: off at 241.., on 4 further
  sty t0
  cpy bn_lv
  beq :+
  bcs :++
: clc
  adc #4
: clc
  adc t0
  sta vbuf,x
  inx
  iny
  cpy #4
  bne :---
  rts
@nb:
  lda bn_n
  cmp bn_shown+1
  beq @nn
  sta bn_shown+1
  sta sc_add
  lda #0
  sta sc_add+1
  G0 bin_digits
  jsr call0
  lda #$20
  sta ptr+1
  lda #$6E
  sta ptr
  lda #2
  ldy #0
  jsr vb_open
  lda sc_dig+4
  beq :+
  clc
  adc #TID_D0
: sta vbuf,x
  lda sc_dig+5
  clc
  adc #TID_D0
  sta vbuf+1,x
  rts
@nn:
  ; the clock: blinks in the last five seconds
  lda #0
  ldy bn_sec
  cpy #6
  bcs :+
  lda g_frame
  and #8
: sta t5
  cmp bn_shown+3
  bne @tc
  lda bn_sec
  cmp bn_shown+2
  beq @r
@tc:
  lda t5
  sta bn_shown+3
  lda bn_sec
  sta bn_shown+2
  sta sc_add
  lda #0
  sta sc_add+1
  G0 bin_digits
  jsr call0
  lda #$20
  sta ptr+1
  lda #$7D
  sta ptr
  lda #2
  ldy #0
  jsr vb_open
  lda bn_shown+3
  bne @blank
  lda sc_dig+4
  clc
  adc #TID_D0
  sta vbuf,x
  lda sc_dig+5
  clc
  adc #TID_D0
  sta vbuf+1,x
  rts
@blank:
  lda #0
  sta vbuf,x
  sta vbuf+1,x
@r:
  rts

; ---------------- the play HUD's centre (called from hud_update every frame) ----------------
; STAGE n (ROUND-STAGE from round 2) with the stage's name, then HI-SCORE and the best, about 3 seconds each;
; a new stage opens on its STAGE side (the arcade's drawHud).
.segment "WRAM"
hc_t:     .res 1
hc_side:  .res 1
.segment "BONUS"
hud_center:
  lda g_tut               ; (the tutorial's HUD is its own: tut.s)
  beq :+
  rts
: inc hc_t
  lda hc_t
  cmp #180
  bcc :+
  lda #0
  sta hc_t
  lda hc_side
  eor #1
  sta hc_side
  jmp @draw
: lda hud_dirty
  and #HUD_HI|HUD_STAGE
  bne @draw
  rts
@draw:
  lda hud_dirty
  and #<~(HUD_HI|HUD_STAGE)
  sta hud_dirty
  ; row 1 (NT row 2), columns 11-22
  lda #$20
  sta ptr+1
  lda #$4B
  sta ptr
  lda #12
  ldy #0
  jsr vb_open
  stx t5
  ldy #11
  lda #0
: sta vbuf,x
  inx
  dey
  bpl :-
  ldx t5
  lda hc_side
  bne @hi1
  lda g_round
  cmp #2
  bcs @r2
  inx
  jsr hc_stw
  lda g_stage
  clc
  adc #TID_D1
  sta vbuf,x
  jmp @row3
@r2:
  jsr hc_stw
  lda g_round
  cmp #10
  bcc :+
  lda #9
: clc
  adc #TID_D0
  sta vbuf,x
  lda #TID_DASH
  sta vbuf+1,x
  lda g_stage
  clc
  adc #TID_D1
  sta vbuf+2,x
  jmp @row3
@hi1:
  inx
  ldy #0
: lda hc_hiw,y
  sta vbuf,x
  inx
  iny
  cpy #8
  bne :-
@row3:
  ; row 2 (NT row 3), columns 9-22
  lda #$20
  sta ptr+1
  lda #$69
  sta ptr
  lda #14
  ldy #0
  jsr vb_open
  stx t5
  ldy #13
  lda #0
: sta vbuf,x
  inx
  dey
  bpl :-
  lda hc_side
  bne @hi2
  ldy g_stage
  lda hc_noff,y
  clc
  adc t5
  tax
  lda hc_nlen,y
  sta t6
  lda hc_nlo,y
  sta ptr
  lda hc_nhi,y
  sta ptr+1
  ldy #0
: lda (ptr),y
  sta vbuf,x
  inx
  iny
  cpy t6
  bne :-
  rts
@hi2:
  lda t5
  clc
  adc #4
  tax
  ldy #0
: lda hi_d,y
  clc
  adc #TID_D0
  sta vbuf,x
  inx
  iny
  cpy #6
  bne :-
  rts
hc_stw:
  ldy #0
: lda hc_stagew,y
  sta vbuf,x
  inx
  iny
  cpy #6
  bne :-
  rts
hc_stagew: TX "STAGE "
hc_hiw:    TX "HI-SCORE"
; the stages' names (tools/stages.js), centred in columns 9-22: hc_n0-4 in gen/bg.inc, in white letters (tools/bgart.py)
hc_nlo:  .byte <hc_n0, <hc_n1, <hc_n2, <hc_n3, <hc_n4
hc_nhi:  .byte >hc_n0, >hc_n1, >hc_n2, >hc_n3, >hc_n4
hc_nlen: .byte 12, 12, 14, 12, 11
hc_noff: .byte 1, 1, 0, 1, 1
