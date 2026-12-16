; PETTANTAN! (Famicom) — CONTINUE? and GAME OVER as the arcade tells them (bitbox/games/mochi/screens.js): Kurobane
; flicks a bill a second at Tsukimi while the incense burns down; YES pays (PAID!, the bills burn, TCH!); NO or the
; time running out brings the avalanche (PAST DUE, her ears, a white flag); then the clouds gather, the Mochi King rises
; laughing and his seal slams GAME OVER. tools/between.js draws the arcade's pictures and compiles each phase into
; frames (src/gen/between.inc, the player in src/btcore.inc); this file runs them. claude/mochi-famicom-spec.md §28.
;   count, YES  16 KB bank 4 (btA)   the avalanche  bank 9 (btB)   GAME OVER  bank 3 (btC)
; Without a continue left (cont_enter is not called) GAME OVER starts with the avalanche: the count's last picture is
; made with rendering off and the plaque's palette stays black (bw_dir), as the arcade leaves the plaque out.

.segment "WRAM"
bw_bank:  .res 1          ; the 16 KB bank of the phase running
bw_entry: .res 2          ; its frame routine
bw_sp:    .res 2          ; the next frame's ops
bw_plo:   .res 2          ; the phase's metasprite tables (lo bytes, hi bytes)
bw_phi:   .res 2
bw_t:     .res 2          ; frames into the phase
bw_op:    .res 16         ; per sprite slot: picture ($FF off), x (+64, 9 bits), y
bw_ox:    .res 16
bw_oxh:   .res 16
bw_oy:    .res 16
bw_ff:    .res 1          ; bit 7: frames without their sprites and sounds (the rush after NO; the hidden start)
bw_dir:   .res 1          ; bit 7: GAME OVER without a continue (no plaque, no seconds)
bw_sel:   .res 1          ; CONTINUE?'s tablet: 0 YES, 1 NO
bw_pend:  .res 1          ; bit 7: the other tablet still to put out (next frame)
bw_pc:    .res 1          ; the play screen's PPUCTRL
bw_ys:    .res 1

.segment "FIXED"
; the mode's frame (M_CONTINUE, M_GAMEOVER): the phase's own bank and routine
bw_step:
  lda bw_bank
  jsr set_bank8
  jmp (bw_entry)
; bw_go: the phase from the next frame: A = bank, X / Y = its routine
bw_go:
  sta bw_bank
  stx bw_entry
  sty bw_entry+1
  rts

BT_YES_END = 57
BT_COUNT_END = 599        ; (frame 0 is the start's)
BT_CRUSH_END = 171
BT_OVER_END = 300

; ======================================================================== count and YES (bank 4)
.segment "BONUS"
.scope btA
.include "btcore.inc"

; the screen as the count starts (rendering off): name table 0, the count's first frame, CREDIT, the tablets
open:
  jsr ppu_off
  lda #0
  sta irq_on
  sta bw_ff
  sta bw_pend
  sta scroll_x
  sta scroll_y
  lda ppu_ctrl
  sta bw_pc
  and #$fc
  sta ppu_ctrl
  jsr mus_stop
  jsr oam_clear
  lda #$20
  sta PPUADDR
  lda #0
  sta PPUADDR
  lda #<bt_count_nt
  sta ptr
  lda #>bt_count_nt
  sta ptr+1
@run:                     ; [n (1-127) literal bytes] / [128 + n, byte]: n times
  jsr rd
  tax
  beq @done
  bmi @rep
: jsr rd
  sta PPUDATA
  dex
  bne :-
  beq @run
@rep:
  txa
  and #$7f
  tax
  jsr rd
: sta PPUDATA
  dex
  bne :-
  beq @run
@done:
  lda #$A0                ; (vertical mirroring now: the play's horizontal one would make $2400 table 0 again)
  sta VRC_CTRL
  lda #$24                ; name table 1 blank (tile 0, palette 0): GAME OVER's hidden table starts from it, the same
  sta PPUADDR             ; whichever way the scene came (tools/between.js run('over'))
  lda #0
  sta PPUADDR
  tax
  ldy #4
: sta PPUDATA
  dex
  bne :-
  dey
  bne :-
  lda #<bt_count_pics_lo
  sta bw_plo
  lda #>bt_count_pics_lo
  sta bw_plo+1
  lda #<bt_count_pics_hi
  sta bw_phi
  lda #>bt_count_pics_hi
  sta bw_phi+1
  lda #<bt_count_stream
  ldx #>bt_count_stream
  jsr pstart
  jsr pframe
  jsr vb_flush
  lda #0
  sta bw_t
  rts
rd:
  ldy #0
  lda (ptr),y
  inc ptr
  bne :+
  inc ptr+1
: rts

; ---- CONTINUE? (from cont_enter)
cont_enter:
  lda #0
  sta bw_dir
  sta bw_sel
  jsr open
  jsr tabs
  jsr vb_flush
  jsr ppu_on
  lda #4
  ldx #<count
  ldy #>count
  jmp bw_go
credits: .word bt_credit0, bt_credit1, bt_credit2
tabs:                     ; the chosen tablet lit (the other: bw_pend, next frame)
  lda bw_sel
  bne :+
  lda #<bt_tab0_on
  ldx #>bt_tab0_on
  jmp poverlay
: lda #<bt_tab1_on
  ldx #>bt_tab1_on
  jmp poverlay
tab_off:
  lda bw_sel
  bne :+
  lda #<bt_tab1_off
  ldx #>bt_tab1_off
  jmp poverlay
: lda #<bt_tab0_off
  ldx #>bt_tab0_off
  jmp poverlay

count:
  bit bw_ff
  bpl :+
  jmp rush
: bit bw_pend
  bpl :+
  lda #0
  sta bw_pend
  jsr tab_off
: lda bw_t+1              ; the choice from frame 21 (as before)
  bne :+
  lda bw_t
  cmp #21
  bcc @play
: lda pad_new
  and #BTN_L|BTN_R|BTN_U|BTN_D
  beq :+
  lda bw_sel
  eor #1
  sta bw_sel
  lda #SFX_MOVE
  jsr sfx
  jsr tabs
  lda #$80
  sta bw_pend
: lda pad_new
  and #BTN_A|BTN_ST
  beq @play
  lda bw_sel
  beq yes
  ; NO: the rest of the count rushes through (the incense burns down, the bills come down), then the avalanche
  lda #SFX_SELECT
  jsr sfx
  lda #0
  sta g_cont
  lda #$80
  sta bw_ff
  jmp rush
@play:
  jsr pframe
  lda bw_t+1              ; CREDIT n: its digit as the count's 18th frame writes CREDIT (the rows it is on come
  bne :+                  ; into view then)
  lda bw_t
  cmp #17
  bne :+
  lda g_cont
  asl
  tax
  lda credits,x
  pha
  lda credits+1,x
  tax
  pla
  jsr poverlay
: lda #<BT_COUNT_END
  ldx #>BT_COUNT_END
  jsr ptick
  bcs crush
  rts
rush:                     ; the count's frames, as many as one vblank takes (each ≤ 23 of its 100)
  jsr pframe
  lda #<BT_COUNT_END
  ldx #>BT_COUNT_END
  jsr ptick
  bcs @end
  lda vb_cost
  cmp #70
  bcc rush
  rts
@end:
  lda #0
  sta bw_ff
crush:                    ; → the avalanche (bank 9), GAME OVER's music from it
  lda #M_GAMEOVER
  sta g_mode
  lda #9
  ldx #<btB_enter
  ldy #>btB_enter
  jmp bw_go

yes:                      ; YES: on from this stage, lives back, the score from 0
  dec g_cont
  inc g_conts
  lda #3                  ; (3 in every mode, as the arcade's)
  sta lives
  lda #0
  ldx #5
: sta score_d,x
  sta nl_d,x
  dex
  bpl :-
  lda #2
  sta nl_d+1
  lda #HUD_SCORE|HUD_LIVES
  ora hud_dirty
  sta hud_dirty
  lda #SFX_COIN
  jsr sfx
  lda #<bt_yes_pics_lo
  sta bw_plo
  lda #>bt_yes_pics_lo
  sta bw_plo+1
  lda #<bt_yes_pics_hi
  sta bw_phi
  lda #>bt_yes_pics_hi
  sta bw_phi+1
  lda #<bt_yes_stream
  ldx #>bt_yes_stream
  jsr pstart
  lda #4
  ldx #<yes_step
  ldy #>yes_step
  jsr bw_go
yes_step:
  jsr pframe
  lda #BT_YES_END
  ldx #0
  jsr ptick
  bcs :+
  rts
: ; back to the stage as it stood (its name tables are kept in nt_copy), READY
  jsr ppu_off
  lda #0
  sta irq_on
  sta scroll_y
  lda bw_pc
  sta ppu_ctrl
  lda #$a4                ; (horizontal mirroring, as the play screen's bands have it, before the NMI sets it)
  sta VRC_CTRL
  lda #<nt_copy
  sta ptr
  lda #>nt_copy
  sta ptr+1
  lda #$20
  jsr nt_put
  lda #$28
  jsr nt_put
  lda #29
  jsr set_bankC
  jsr lvl_id
  jsr stage_bg_banks
  lda #$80
  sta irq_on
  lda #HUD_BONUS|HUD_STAGE|HUD_SCORE|HUD_LIVES|HUD_HI|HUD_METER
  sta hud_dirty
  lda #<hud_labels
  ldx #>hud_labels
  jsr game_call
  lda #<life_reset
  ldx #>life_reset
  jsr game_call
  jsr oam_clear
  jsr ppu_on
  lda #<ready_enter
  ldx #>ready_enter
game_call:                ; a routine of the GAME bank
  sta far_ptr
  stx far_ptr+1
  lda #0
  jmp far_call
nt_put:                   ; A = PPU high byte: 1 KB from (ptr) on
  sta PPUADDR
  lda #0
  sta PPUADDR
  ldx #4
  ldy #0
: lda (ptr),y
  sta PPUDATA
  iny
  bne :-
  inc ptr+1
  dex
  bne :-
  rts

; ---- GAME OVER without a continue (from over_enter): the count's last picture, made with rendering off
direct_enter:
  lda #$80
  sta bw_dir
  lda #0
  sta g_cont
  jsr open
  lda #$80
  sta bw_ff
: jsr pframe
  jsr vb_flush
  lda #<BT_COUNT_END
  ldx #>BT_COUNT_END
  jsr ptick
  bcc :-
  lda #0
  sta bw_ff
  jmp crush
.endscope
btA_cont_enter = btA::cont_enter
btA_direct_enter = btA::direct_enter

; ======================================================================== the avalanche (bank 9)
.segment "TUTBG2"
.scope btB
.include "btcore.inc"
enter:
  lda #<bt_crush_pics_lo
  sta bw_plo
  lda #>bt_crush_pics_lo
  sta bw_plo+1
  lda #<bt_crush_pics_hi
  sta bw_phi
  lda #>bt_crush_pics_hi
  sta bw_phi+1
  lda #<bt_crush_stream
  ldx #>bt_crush_stream
  jsr pstart
  lda #9
  ldx #<step
  ldy #>step
  jsr bw_go
  lda nmi_mode            ; (without a continue: rendering is still off)
  bmi step
  jsr pframe
  jsr vb_flush
  lda #255
  ldx #0
  jsr ptick
  jmp ppu_on
step:
  jsr pframe
  lda #BT_CRUSH_END
  ldx #0
  jsr ptick
  bcs :+
  rts
: lda #3
  ldx #<btC_enter
  ldy #>btC_enter
  jmp bw_go
.endscope
btB_enter = btB::enter

; ======================================================================== GAME OVER (bank 3)
.segment "SCRDATA"
.scope btC
.include "btcore.inc"
enter:
  lda #0                  ; (palette 0 is the clouds' and the King's from here: without a continue it was kept black
  sta bw_dir              ; for the plaque, and the night stayed black; the phase's first frame writes all 32)
  lda #<bt_over_pics_lo
  sta bw_plo
  lda #>bt_over_pics_lo
  sta bw_plo+1
  lda #<bt_over_pics_hi
  sta bw_phi
  lda #>bt_over_pics_hi
  sta bw_phi+1
  lda #<bt_over_stream
  ldx #>bt_over_stream
  jsr pstart
  lda #3
  ldx #<step
  ldy #>step
  jsr bw_go
step:
  lda bw_t                ; (the last frame stays)
  cmp #<(BT_OVER_END - 1)
  lda bw_t+1
  sbc #>(BT_OVER_END - 1)
  bcs @hold
  jsr pframe
  lda bw_t+1              ; the score after SCORE (its digits' tiles: bt_digit)
  bne @hold
  lda bw_t
  cmp #71
  bne @hold
  lda ppu_ctrl            ; (into the table on show: the stream's last flip decides which)
  and #1
  asl
  asl
  ora #>BT_SCORE_AT
  sta ptr+1
  lda #<BT_SCORE_AT
  sta ptr
  lda #6
  ldy #0
  jsr vb_open
  ldy #0
: lda score_d,y
  sty t0
  tay
  lda bt_digit,y
  sta vbuf,x
  inx
  ldy t0
  iny
  cpy #6
  bne :-
@hold:
  lda #<BT_OVER_END
  ldx #>BT_OVER_END
  jsr ptick
  bcs @out
  lda bw_t+1
  bne :+
  lda bw_t
  cmp #61
  bcc @r
: lda pad_new
  and #BTN_A|BTN_ST
  bne @out
@r:
  rts
@out:
  lda #0
  sta irq_on
  sta scroll_y
  sta bw_dir
  lda ppu_ctrl
  and #$fc
  sta ppu_ctrl
  jsr oam_clear
  SCRCALL after_game
  rts
.endscope
btC_enter = btC::enter
