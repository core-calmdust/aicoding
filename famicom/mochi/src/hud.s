; PETTANTAN! (Famicom) — the stage background on screen: loading it, the HUD, eaten dango, springs and mortars,
; the animated tile banks, and boxes of text (READY!, HURRY! ...) drawn into the background and taken away again.
; The nametable is drawn one row lower than the screen (scroll y = 8): screen row k is nametable row k + 1.
.segment "WRAM"
nt_copy:  .res 1024     ; the stage's nametable + attributes as they stand (eaten dango included)
dg_eat:   .res 80       ; per dango: tiles left when eaten (top, bottom)
alt_n:    .res 1
alt_data: .res 64       ; bgN_alt entries (kind, cells, hi, lo, normal tiles, other tiles)
alt_off:  .res 8
box_on:   .res 1
box_r0:   .res 1
box_c0:   .res 1
box_w:    .res 1
box_h:    .res 1
hi_d:     .res 6        ; the high score shown (this mode's best)

.segment "FIXED"
; stage_bg: draw the stage's background (rendering off). A = background index (0-4 stages, 5 bonus)
stage_bg_banks:           ; palette and CHR banks only (A = background)
  sta t9
  lda bank8
  pha
  lda #3
  jsr set_bank8
  jsr sbg_pal
  jsr sbg_banks
  pla
  jmp set_bank8
sbg_pal:
  ldx t9
  lda bg_pal_lo,x
  sta ptr
  lda bg_pal_hi,x
  sta ptr+1
  ldy #15
: lda (ptr),y
  sta pal_buf,y
  lda spr_pal,y
  sta pal_buf+16,y
  dey
  bpl :-
  lda pal_buf             ; $3F10 mirrors $3F00: the sky
  sta pal_buf+16
  lda #1
  sta pal_dirty
  rts
sbg_banks:               ; the stage's CHR bank table (deduplicated banks) → bg_tab, R0-R3
  ldx t9
  lda bg_banks_lo,x
  sta ptr
  lda bg_banks_hi,x
  sta ptr+1
  ldy #17
: lda (ptr),y
  sta bg_tab,y
  dey
  bpl :-
  ldx #3
: lda bg_tab,x
  sta chr_bank,x
  dex
  bpl :-
  lda #CHR_R6             ; sprite banks R6 R7 (R4 Pyon, R5 tengu: set while drawing)
  sta chr_bank+6
  lda #CHR_R7
  sta chr_bank+7
  rts
stage_bg:
  sta t9
  lda bank8
  pha
  lda #3
  jsr set_bank8
  jsr sbg_pal
  ldx t9
  ; palettes (done above)
  lda bg_pal_lo,x
  sta ptr
  lda bg_pal_hi,x
  sta ptr+1
  ; nametable + attributes → WRAM copy and the PPU
  lda bg_nt_lo,x
  sta ptr
  lda bg_nt_hi,x
  sta ptr+1
  lda #<nt_copy
  sta ptr2
  lda #>nt_copy
  sta ptr2+1
  lda #$20
  sta PPUADDR
  lda #0
  sta PPUADDR
  ldx #4
  ldy #0
: lda (ptr),y
  sta (ptr2),y
  sta PPUDATA
  iny
  bne :-
  inc ptr+1
  inc ptr2+1
  dex
  bne :-
  ; eaten tiles
  ldx t9
  lda bg_eat_lo,x
  sta ptr
  lda bg_eat_hi,x
  sta ptr+1
  ldy #79
: lda (ptr),y
  sta dg_eat,y
  dey
  bpl :-
  lda bg_alt_lo,x
  sta ptr
  lda bg_alt_hi,x
  sta ptr+1
  ldy #0
  lda (ptr),y
  sta alt_n
  ldy #63
: lda (ptr),y
  sta alt_data-1,y
  dey
  bne :-
  ; where each alternate entry starts
  ldx #0
  ldy #0
: cpx alt_n
  beq :+
  tya
  sta alt_off,x
  lda alt_data+1,y        ; cells
  asl
  clc
  adc #4
  sta t0
  tya
  clc
  adc t0
  tay
  inx
  bne :-
: ; CHR banks: R0 R1 static, R2 dango bob, R3 font + conveyor/glass
  jsr sbg_banks
  lda #8
  sta scroll_y
  lda #0
  sta scroll_x
  sta box_on
  pla
  jmp set_bank8

.segment "WRAM"
bg_tab:   .res 18          ; R0, R1, 8 x R2 (dango bob), 8 x R3 (conveyor phase x glass)

.segment "GAME"
; bg_anim: the dango bob (bank R2, 8 steps over 88 frames) and the conveyors / glass floors (bank R3)
bg_anim:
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
  ; conveyor phase (frame >> 2) & 3, glass shown unless off or blinking off in its warning
  lda g_frame
  lsr
  and #6                  ; phase * 2
  sta t0
  lda blink_on
  beq @off
  lda blink_warn
  beq @on
  lda g_frame
  and #4
  beq @on
@off:
  inc t0
@on:
  ldy t0
  lda bg_tab+10,y
  sta chr_bank+3
  ; springs squashed while their timer runs
  ldx alt_n
  beq @r
  dex
@a:
  ldy alt_off,x
  lda alt_data,y
  bne @mortar
  ; spring k: the spring list follows the same order
  stx t5
  lda #0
  sta t6
  ; which spring is this entry? (entries are springs first, then mortars)
  txa
  tay
  lda spr_hit,y
  beq :+
  sec
  sbc #1
  sta spr_hit,y
  lda #1
  sta t6
: lda t6
  cmp spr_sq,y
  beq @n
  sta spr_sq,y
  jsr alt_put
  jmp @n
@mortar:                  ; mortar k = entry - springs: flat while the kine is down (70..83)
  stx t5
  txa
  sec
  sbc lv_nspr
  tay
  lda #0
  sta t6
  lda mal_c,y
  cmp #70
  bcc :+
  cmp #84
  bcs :+
  inc t6
: lda t6
  cmp mal_dn,y
  beq @n
  sta mal_dn,y
  jsr alt_put
@n:
  ldx t5
  dex
  bpl @a
@r:
  rts
; alt_put: entry X (t5), t6 = 0 normal / 1 other → queue the tiles
alt_put:
  ldy alt_off,x
  lda alt_data+2,y
  sta ptr+1
  lda alt_data+3,y
  sta ptr
  lda alt_data+1,y
  sta t7                  ; cells
  tya
  clc
  adc #4
  ldx t6
  beq :+
  adc t7
: sta t8                  ; first tile
  lda t7
  ldy #0
  jsr vb_open
  ldy t8
  lda t7
  sta t9
: lda alt_data,y
  sta vbuf,x
  inx
  iny
  dec t9
  bne :-
  rts

; bg_eat: X = dango → its two tiles become what was under it (also in the WRAM copy)
bg_eat:
  txa
  asl
  tay
  lda dg_eat,y
  sta t0
  lda dg_eat+1,y
  sta t1
  ; NT address of the top tile: (r - 1) * 32 + c  (screen row r - 2 = NT row r - 1)
  lda dg_r,x
  sec
  sbc #1
  sta t2
  lda #0
  sta ptr+1
  lda t2
  asl
  asl
  asl
  asl
  rol ptr+1
  asl
  rol ptr+1
  ora dg_c,x
  sta ptr
  ; WRAM copy
  lda ptr
  clc
  adc #<nt_copy
  sta ptr2
  lda ptr+1
  adc #>nt_copy
  sta ptr2+1
  ldy #0
  lda t0
  sta (ptr2),y
  ldy #32
  lda t1
  sta (ptr2),y
  lda ptr+1
  ora #$20
  sta ptr+1
  lda #2
  ldy #$80
  jsr vb_open
  lda t0
  sta vbuf,x
  lda t1
  sta vbuf+1,x
  rts

; ---------------- the HUD ----------------
hud_labels:               ; NT row 2: 1UP ... HI-SCORE ... BONUS (once per stage; rendering off)
  lda #$20
  sta PPUADDR
  lda #$41
  sta PPUADDR
  ldx #0
: lda hud_row2,x
  sta PPUDATA
  inx
  cpx #30
  bne :-
  rts
hud_row2:
  .byte TID_D1, TID_U, TID_P, 0, 0, 0, 0, 0, 0, 0, 0, TID_H, TID_I, TID_DASH, TID_S, TID_C, TID_O, TID_R, TID_E, 0, 0, 0, 0, 0, 0, TID_B, TID_O, TID_N, TID_U, TID_S

; hud_update: whatever changed (queued writes)
hud_update:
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
  ; a new best shows at once
  ldx #0
: lda score_d,x
  cmp hi_d,x
  bcc @ns0
  bne @newhi
  inx
  cpx #6
  bne :-
  jmp @ns0
@newhi:
  ldx #5
: lda score_d,x
  sta hi_d,x
  dex
  bpl :-
  lda hud_dirty
  ora #HUD_HI
  sta hud_dirty
@ns0:
  lda hud_dirty
  and #<~HUD_SCORE
  sta hud_dirty
  rts                     ; one item a frame keeps the queue short
@ns:
  lda hud_dirty
  and #HUD_HI
  beq @nh
  lda #$20
  sta ptr+1
  lda #$6D
  sta ptr
  lda #6
  ldy #0
  jsr vb_open
  ldy #0
: lda hi_d,y
  clc
  adc #TID_D0
  sta vbuf,x
  inx
  iny
  cpy #6
  bne :-
  lda hud_dirty
  and #<~HUD_HI
  sta hud_dirty
  rts
@nh:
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
  lda hud_dirty
  and #<~HUD_LIVES
  sta hud_dirty
  rts
@nl:
  lda hud_dirty
  and #HUD_BONUS
  beq @nb
  lda #$20
  sta ptr+1
  lda #$7B
  sta ptr
  lda g_bonus
  sta sc_add
  lda g_bonus+1
  sta sc_add+1
  jsr bin_digits
  lda #4
  ldy #0
  jsr vb_open
  ldy #2
: lda sc_dig,y
  clc
  adc #TID_D0
  sta vbuf,x
  inx
  iny
  cpy #6
  bne :-
  lda hud_dirty
  and #<~HUD_BONUS
  sta hud_dirty
  rts
@nb:
  lda hud_dirty
  and #HUD_METER
  bne @far4670
  jmp @nm
@far4670:
  lda #$20
  sta ptr+1
  lda #$68
  sta ptr
  lda #5
  ldy #0
  jsr vb_open
  lda pow
  ora pow+1
  bne :+
  lda #0
  sta vbuf,x
  sta vbuf+1,x
  sta vbuf+2,x
  sta vbuf+3,x
  sta vbuf+4,x
  jmp @mdone
: lda #TID_FANICO
  sta vbuf,x
  ; px lit = ceil(32 * pow / pow_max) → fill 4 cells of 8
  stx t5
  lda pow
  sta m_a
  lda pow+1
  sta m_a+1
  lda #32
  jsr mulq                ; pow * 32 / 256
  lda m_q
  sta m_a
  lda m_q+1
  sta m_a+1
  lda pow_max+1           ; / (pow_max / 256) → pow_max is 720 or 1080: / 2.8125 or 4.22 → use pow_max >> 6
  lda pow_max
  sta t0
  lda pow_max+1
  lsr
  ror t0
  lsr
  ror t0
  lsr
  ror t0
  lsr
  ror t0
  lsr
  ror t0
  lsr
  ror t0
  lda t0
  lsr
  lsr
  jsr div16_8             ; ≈ pow * 32 / pow_max
  lda m_a
  cmp #32
  bcc :+
  lda #32
: sta t6
  ldx t5
  ldy #4
: lda t6
  cmp #8
  bcc :+
  lda #8
: sta t7
  clc
  adc #TID_METER
  sta vbuf+1,x
  lda t6
  sec
  sbc t7
  sta t6
  inx
  dey
  bne :--
@mdone:
  lda hud_dirty
  and #<~HUD_METER
  sta hud_dirty
  rts
@nm:
  lda hud_dirty
  and #HUD_STAGE
  beq @r
  lda #$20
  sta ptr+1
  lda #$75
  sta ptr
  lda #3
  ldy #0
  jsr vb_open
  lda #0
  sta vbuf,x
  sta vbuf+1,x
  lda g_round
  cmp #2
  bcc :+
  clc
  adc #TID_D0
  cmp #TID_D9+1
  bcc :++
  lda #TID_D9
: sta vbuf,x
  lda #TID_DASH
  sta vbuf+1,x
: lda g_stage
  clc
  adc #TID_D1
  sta vbuf+2,x
  lda hud_dirty
  and #<~HUD_STAGE
  sta hud_dirty
@r:
  rts

; bin_digits: sc_add (binary) → sc_dig[0..5] decimal
bin_digits:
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
  rts

; ---------------- text boxes in the background ----------------
; A box is drawn (and taken away) a row a frame by box_tick, to keep the NMI's queue short.
; script: row0 (NT, even), col0 (even), width (even), height (even rows), then per line: row offset, col offset,
; length, chars (TID values) ...; $FF ends.
BOX_IDLE  = 0
BOX_FILL  = 1
BOX_ATTR  = 2
BOX_LINES = 3
BOX_SHOWN = 4
BOX_REST  = 5
BOX_RATTR = 6
.segment "WRAM"
box_ph:   .res 1
box_row:  .res 1
box_scr:  .res 2
box_lp:   .res 1
.segment "GAME"
; box_open: A/X = script lo/hi (closes any box first)
box_open:
  sta box_scr
  stx box_scr+1
  lda box_on
  beq :+
  ; restore the old one at once is too much for a frame: just let the new one start after it is gone
  lda #BOX_REST
  sta box_ph
  lda #0
  sta box_row
  lda #1
  sta box_next
  rts
: lda #0
  sta box_next
box_start:
  lda box_scr
  sta ptr2
  lda box_scr+1
  sta ptr2+1
  ldy #0
  lda (ptr2),y
  sta box_r0
  iny
  lda (ptr2),y
  sta box_c0
  iny
  lda (ptr2),y
  sta box_w
  iny
  lda (ptr2),y
  sta box_h
  lda #1
  sta box_on
  lda #BOX_FILL
  sta box_ph
  lda #0
  sta box_row
  lda #4
  sta box_lp
  rts
box_close:
  lda box_on
  bne :+
  rts
: lda #BOX_REST
  sta box_ph
  lda #0
  sta box_row
  sta box_next
  rts
.segment "WRAM"
box_next: .res 1
.segment "GAME"
box_tick:
  lda box_ph
  cmp #BOX_FILL
  bne @nf
  lda box_r0
  clc
  adc box_row
  jsr nt_rowaddr
  lda ptr
  clc
  adc box_c0
  sta ptr
  lda box_w
  ldy #0
  jsr vb_open
  ldy box_w
  lda #0
: sta vbuf,x
  inx
  dey
  bne :-
  inc box_row
  lda box_row
  cmp box_h
  bne :+
  lda #BOX_ATTR
  sta box_ph
: rts
@nf:
  cmp #BOX_ATTR
  bne @na
  lda #1
  sta t6
  jsr box_attr
  lda #BOX_LINES
  sta box_ph
  rts
@na:
  cmp #BOX_LINES
  bne @nl
  lda box_scr
  sta ptr2
  lda box_scr+1
  sta ptr2+1
  ldy box_lp
  lda (ptr2),y
  cmp #$FF
  bne :+
  lda #BOX_SHOWN
  sta box_ph
  rts
: clc
  adc box_r0
  jsr nt_rowaddr
  ldy box_lp
  iny
  lda (ptr2),y
  clc
  adc box_c0
  adc ptr
  sta ptr
  iny
  lda (ptr2),y
  sta t7
  iny
  sty t8
  lda t7
  ldy #0
  jsr vb_open
  ldy t8
: lda (ptr2),y
  sta vbuf,x
  inx
  iny
  dec t7
  bne :-
  sty box_lp
  rts
@nl:
  cmp #BOX_REST
  bne @nr
  lda box_r0
  clc
  adc box_row
  jsr nt_rowaddr
  lda ptr
  clc
  adc box_c0
  sta ptr
  sta ptr2
  lda ptr+1
  and #$03
  sta ptr2+1
  lda ptr2
  clc
  adc #<nt_copy
  sta ptr2
  lda ptr2+1
  adc #>nt_copy
  sta ptr2+1
  lda box_w
  ldy #0
  jsr vb_open
  ldy #0
: lda (ptr2),y
  sta vbuf,x
  inx
  iny
  cpy box_w
  bne :-
  inc box_row
  lda box_row
  cmp box_h
  bne :+
  lda #BOX_RATTR
  sta box_ph
: rts
@nr:
  cmp #BOX_RATTR
  bne @r
  lda #0
  sta t6
  jsr box_attr
  lda #0
  sta box_on
  sta box_ph
  lda box_next
  beq @r
  jmp box_start
@r:
  rts
; nt_rowaddr: A = NT row → ptr = $2000 + row * 32
nt_rowaddr:
  sta ptr
  lda #0
  sta ptr+1
  lda ptr
  asl
  asl
  asl
  asl
  rol ptr+1
  asl
  rol ptr+1
  sta ptr
  lda ptr+1
  ora #$20
  sta ptr+1
  rts
box_attr:                 ; t6 = 1: palette 3 over the box, 0: back to the copy
  lda box_c0
  lsr
  sta t0                  ; bx0
  lda box_c0
  clc
  adc box_w
  lsr
  sta t1                  ; bx1 + 1
  lda box_r0
  lsr
  sta t2                  ; by0
  lda box_r0
  clc
  adc box_h
  lsr
  sta t3                  ; by1 + 1
  lda t2
  lsr
  sta t4                  ; attribute row
@ar:
  lda t4
  asl
  asl
  asl
  sta t5                  ; index of the row's first byte
  lda #$23
  sta ptr+1
  lda #$C0
  clc
  adc t5
  sta ptr
  lda #8
  ldy #0
  jsr vb_open
  stx t7
  lda #0
  sta t8                  ; byte in the row
@ab:
  lda t5
  clc
  adc t8
  tax
  lda nt_copy+960,x
  sta t9
  lda t6
  beq @put
  ldy #0                  ; quadrant 0-3
@q:
  tya
  and #1
  sta t10
  lda t8
  asl
  ora t10                 ; bx
  cmp t0
  bcc @nq
  cmp t1
  bcs @nq
  tya
  lsr
  sta t10
  lda t4
  asl
  ora t10                 ; by
  cmp t2
  bcc @nq
  cmp t3
  bcs @nq
  sty t10
  lda #3
  ldx t10
  beq :++
: asl
  asl
  dex
  bne :-
: ora t9
  sta t9
  ldy t10
@nq:
  iny
  cpy #4
  bne @q
@put:
  ldx t7
  lda t9
  sta vbuf,x
  inc t7
  inc t8
  lda t8
  cmp #8
  bne @ab
  inc t4
  lda t4
  asl
  cmp t3
  bcs @far9270
  jmp @ar
@far9270:
  rts
