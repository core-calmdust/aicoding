; GHOST TRAIN (SFC) — the HUD (game.js drawHud), on BG3 over its own lines: rows 0-1 at the top (lines 0-15), row 2
; at the bottom (lines 216-223, under the separator line 215). Every cell has a tile of its own (slots HUD_T0 + cell),
; composed here from the arcade font at any pixel position and sent when it changes, so text sits where the browser
; puts it and each cell picks its palette. 2bpp: BG3 palettes 6 and 7, three colours each:
;   top     pal 6: 1 = p (1UP), 2 = m / x (STAGE / HI-SCORE, swapped with the label), 3 = l (the clock)
;           pal 7: 1 = C (the ghost), 2 = 7 (values), 3 = 7 / 8 (the time; grey once over par)
;   bottom  pal 6: 1 = '1', 2 = '2', 3 = the battery's fill (h / m / p)   pal 7: 1 = the label (l / p), 2 = s (tickets)
; The top colours are written at each vblank, the bottom ones by HDMA (channel 2) on lines 200-204 (BG3 palettes 6-7
; show nowhere on the world lines).

HUD_T0 = 416                 ; BG3 tile slot of cell 0 (96 cells: rows 0-2 × 32)
VR_HUDT = VR_CHR3 + HUD_T0*8
VR_HUDM = VR_MAP3 + $400     ; the map's second screen (columns 32-63)
HC_SC = 1                    ; cells of the fields
HC_C0 = 8                    ; the centre: cells 8-23
HC_C1 = 24
HC_R0 = 25                   ; the right column: icon cell 25, text 26-31
PH_LEN = 180                 ; the centre swaps every 3 s
HUD_LVX = 36                 ; sprites on the HUD lines: the lives (top), the ticket, the speed and the route (bottom)
HUD_TKX = 136
HUD_SPX = 186
HUD_PRX = 226

.segment "ZEROPAGE"
hz0: .res 2
hz1: .res 2
hz2: .res 2
hz3: .res 2
.segment "HIBSS"
hud_buf: .res 96*16
hud_sht: .res 8*256*2         ; FONT7 rows shifted right 0-7 (high byte: the cell, low: the next)
hc_cache: .res 2*512          ; the centre's two faces (rows 0-1, cells 8-23), drawn once (HudCentre)
h_old: .res 48               ; the strings on screen (HudDiff): 0 the score, 16 the centre's number, 32 the time
hb_e: .res 9*16               ; the battery bar's cells empty and full (HudBar mixes them)
hb_f: .res 9*16
hb_px: .res 2                ; the bar's boundary on screen (0: none yet)
hd_a: .res 2                 ; HudDiff: the first and last characters that changed, its old string
hd_b: .res 2
hd_o: .res 2
hd_n: .res 2
hd_x: .res 2
hd_s: .res 2
.segment "BSS"
hud_pal: .res 96             ; per cell: BG3 palette (6 / 7)
hud_dirty: .res 2
hud_lo: .res 4               ; per row: the cells changed (lo > hi: none)
hud_hi: .res 4
hud_mdirty: .res 2           ; the map changed
hud_cols: .res 16            ; CGRAM 24-31 for the top rows
hud_bot: .res 16             ; and for the bottom row
hs: .res 24                  ; a string being built
h_score: .res 4              ; what is on the screen now ($FFFF.. = redraw)
h_phase: .res 2
hud_shtok: .res 2
h_sec: .res 2
h_ghost: .res 2
h_tk: .res 2
h_bar: .res 2
h_flash: .res 2
hud_f0: .res 2               ; the frame the stage began (the centre's swap)
t_sec: .res 2                ; the clock: seconds and its frames (binary)
t_fr: .res 2
uniq: .res 2                 ; different ghosts caught (S.uniq)
tier_t: .res 2               ; frames since a ghost-count tier was reached ($FFFF = none)
hi_score: .res 4             ; BCD
hc_ok: .res 4                ; per face: its picture is in hc_cache
hc_val: .res 4               ; the number face 1's picture shows
.segment "CODE"

; ---- stage start (forced blank): clear, the fixed labels, everything else redrawn on the first update ----
HudInit:
  AI16
  jsr HudSht
  jmp HudInit2
HudShtL:                     ; (the menus' text too: menu.s)
  AI16
  jsr HudSht
  rtl
HudSht:
  lda hud_shtok              ; the font rows' shifts (HudStr), once
  bne @sk2
  ldx #0
@sh: txa
  lsr
  and #$FF
  xba                        ; the dots in the high byte
  sta hz0
  txa
  xba
  lsr                        ; the shift (bits 9-11 of X: X = (s × 256 + b) × 2)
  and #7
  tay
  lda hz0
  cpy #0
  beq :++
: lsr
  dey
  bne :-
: sta f:hud_sht,x
  inx
  inx
  cpx #8*256*2
  bne @sh
  inc hud_shtok
@sk2: rts
HudInit2:
  ldx #0
  lda #0
@c: sta f:hud_buf,x
  inx
  inx
  cpx #96*16
  bne @c
  ldx #0
  A8
  lda #7
@p: sta hud_pal,x
  inx
  cpx #96
  bne @p
  A16
  ; 1UP (p), the clock (l): palette 6
  ldx #0
  A8
  lda #6
@p6: sta hud_pal,x
  inx
  cpx #HC_C1
  bne @p6
  sta hud_pal+HC_R0
  ldx #64+8
@pb: sta hud_pal,x
  inx
  cpx #64+17
  bne @pb
  A16
  lda #8
  sta t0
  stz t1
  stz t2
  lda #1
  sta t3
  lda #.loword(S_1UP)
  ldx #^S_1UP
  jsr HudStrP
  lda stage                  ; (the bonus stage: no clock)
  cmp #16
  bcs :+
  lda #200
  sta t0
  lda #3
  sta t3
  lda #.loword(S_CLOCK)
  ldx #^S_CLOCK
  jsr HudStrP
:   lda #200                   ; the ghost (C), row 1
  sta t0
  lda #1
  sta t1
  sta t3
  lda #.loword(S_GHOST)
  ldx #^S_GHOST
  jsr HudStrP
  lda #4                     ; BATTERY (the label colour), bottom row, a line down
  sta t0
  lda #2
  sta t1
  lda #1
  sta t2
  sta t3
  lda #.loword(S_BATT)
  ldx #^S_BATT
  jsr HudStrP
  ; redraw everything else
  stz hc_ok                  ; (the stage's name, the high score: drawn afresh)
  stz hc_ok+2
  A8
  lda #0
  sta f:h_old
  sta f:h_old+16
  sta f:h_old+32
  A16
  stz h_bar                  ; the bar's two pictures
  jsr HudBarDraw
  ldx #.loword(hud_buf)+72*16
  ldy #.loword(hb_e)
  lda #9*16-1
  phb
  mvn #^hb_e, #^hud_buf
  plb
  lda #60
  sta h_bar
  jsr HudBarDraw
  ldx #.loword(hud_buf)+72*16
  ldy #.loword(hb_f)
  lda #9*16-1
  phb
  mvn #^hb_f, #^hud_buf
  plb
  lda #0
  sta f:hb_px
  lda #$FFFF
  sta h_score
  sta h_phase
  sta h_sec
  sta h_ghost
  sta h_tk
  sta h_bar
  sta h_flash
  sta tier_t
  lda frame
  sta hud_f0
  stz t_sec
  stz t_fr
  stz uniq
  jsr HudFields
  lda #1                     ; (face 1 drawn and kept now, while the screen is off: ≈120 lines in play)
  sta h_phase
  jsr HudCentre
  stz h_phase
  jsr HudCentre
  ; all of it now
  lda #^hud_buf
  sta t7
  lda #$80
  sta t6
  lda #VR_HUDT
  ldx #.loword(hud_buf)
  ldy #96*16
  jsl VqPush
  jsr HudMap
  jsl VqFlush
  stz hud_dirty
  stz hud_mdirty
  lda #$FFFF
  sta hud_lo
  sta hud_lo+2
  stz hud_hi
  stz hud_hi+2
  ; the colours
  jsr HudColours
  lda #^hud_cols
  sta t7
  lda #24
  ldx #.loword(hud_cols)
  ldy #16
  jsl DmaCgram
  rtl

; ---- each frame: the clock, then the fields that changed, queued for the NMI ----
HudUpdate:
  AI16
  lda mode
  cmp #M_PLAY
  bne @c
  inc t_fr
  lda t_fr
  cmp #60
  bcc @c
  stz t_fr
  inc t_sec
@c: lda tier_t
  cmp #$FFFF
  beq :+
  inc tier_t
  lda tier_t
  cmp #120
  bcc :+
  lda #$FFFF
  sta tier_t
: jsr HudFields
  jsr HudColours
  lda #^hud_cols
  sta t7
  lda #24
  ldx #.loword(hud_cols)
  ldy #16
  jsl CgPush
  ; the cells that changed, a range a row
  lda #^hud_buf
  sta t7
  lda #$80
  sta t6
  ldy #0
@r: lda hud_lo,y
  and #$FF
  sta t0
  lda hud_hi,y
  and #$FF
  cmp t0
  bcc @n
  sec
  sbc t0
  inc a
  asl
  asl
  asl
  asl
  sta t1                     ; bytes
  lda t0
  asl
  asl
  asl
  sta t2
  phy
  lda t2                     ; VRAM: cell × 8 words
  clc
  adc #VR_HUDT
  pha
  lda t2
  asl
  clc
  adc #.loword(hud_buf)
  tax
  pla
  ldy t1
  jsl VqPush
  ply
  A8
  lda #$FF
  sta hud_lo,y
  lda #0
  sta hud_hi,y
  A16
@n: iny
  cpy #3
  bne @r
  stz hud_dirty
  lda hud_mdirty
  beq :+
  jsr HudMap
  stz hud_mdirty
: rtl
BIT_TAB: .word 1, 2, 4, 8

HudMapL:
  jsr HudMap
  rtl
; the map: cell i → tile HUD_T0 + i, its palette, priority (over everything)
HudMap:
  .a16
  .i16
  ldx #0
@m: lda hud_pal,x
  and #7
  asl
  asl
  ora #$20                   ; priority
  xba
  sta t0
  txa
  clc
  adc #HUD_T0
  ora t0
  pha
  txa
  asl
  tay
  pla
  sta hud_map,y
  inx
  cpx #96
  bne @m
  lda #^hud_map
  sta t7
  lda #$80
  sta t6
  lda #VR_HUDM
  ldx #.loword(hud_map)
  ldy #96*2
  jsl VqPush
  rts
.segment "BSS"
hud_map: .res 96*2
.segment "CODE"

; the colours this frame: top (CGRAM 24-31) and bottom (for the HDMA)
HudColours:
  .a16
  .i16
  lda f:tut_on               ; (a lesson: tut.s's top colours)
  beq :+
  jsl TutColsL
  bra @bot
: lda #C_p
  sta hud_cols+2
  lda h_phase
  and #1
  beq :+
  lda #C_x
  bra @b
: lda #C_m
@b: sta hud_cols+4
  lda #C_l
  sta hud_cols+6
  lda #C_C
  sta hud_cols+10
  lda #C_7
  sta hud_cols+12
  ; the time: grey once over par (S.tPlay ≥ par × 60)
  lda t_sec
  cmp st_par
  bcc :+
  lda #C_8
  bra @t
: lda #C_7
@t: sta hud_cols+14
  ; bottom: '1', '2', the fill; the label, s
@bot: lda #C_1
  sta hud_bot+2
  lda #C_2
  sta hud_bot+4
  lda bat
  cmp #50*256+1
  bcc :+
  lda #C_h
  bra @f
: cmp #20*256+1
  bcc :+
  lda #C_m
  bra @f
: lda #C_p
@f: sta hud_bot+6
  lda bat
  cmp #20*256
  bcs @l
  lda frame
  and #8
  beq @l
  lda #C_p
  bra @lb
@l: lda #C_l
@lb: sta hud_bot+10
  lda #C_s
  sta hud_bot+12
  rts

; ---- the fields: each drawn again only when what it shows changed ----
HudFields:
  .a16
  .i16
  lda f:tut_on               ; (a lesson: the top rows are tut.s's)
  beq :+
  jmp @tk
:
  ; the centre: STAGE n / the stage's name, or HI-SCORE / the high score, every 3 s
  lda frame
  sec
  sbc hud_f0
  ldx #PH_LEN
  jsr Div16
  and #1
  cmp h_phase
  beq @sc
  sta h_phase
  jsr HudCentre
@sc: ; the score (and the high score shown in the centre)
  lda score
  cmp h_score
  bne :+
  lda score+2
  cmp h_score+2
  beq @tm
: lda score
  sta h_score
  lda score+2
  sta h_score+2
  lda #score
  jsr BcdStr
  lda #8
  sta t0
  lda #1
  sta t1
  stz t2
  lda #2
  sta t3
  ldx #0                     ; (only the digits that changed: a whole redraw is ≈100 lines)
  jsr HudDiff
  bcc :+
  ldx #HC_SC+32
  ldy #HC_SC+32+7
  jsr HudClear
  jsr HudStrHs
  ldx #0
  jsr OldKeep
: lda h_phase
  beq @tm
  jsr HcShown                ; (the number in the centre: only when it changes)
  lda hz0
  cmp hc_val
  bne :+
  lda hz1
  cmp hc_val+2
  beq @tm
: jsr HcNum
@tm: ; the time m:ss, right-aligned to 248 (not in the bonus stage)
  lda stage
  cmp #16
  bcs @gh
  lda t_sec
  cmp h_sec
  beq @gh
  sta h_sec
  lda t_sec
  ldx #60
  jsr Div16
  stx hz0                    ; seconds
  ldy #0
  jsr NumStr                 ; minutes
  lda #':'
  sta hs,y
  iny
  lda hz0
  ldx #10
  jsr DivU8
  clc
  adc #'0'
  sta hs,y
  iny
  txa
  clc
  adc #'0'
  sta hs,y
  iny
  lda #0
  sta hs,y
  jsr RightX
  stz t1
  stz t2
  lda #3
  sta t3
  ldx #32
  jsr HudDiff
  bcc @gh
  ldx #26
  ldy #32
  jsr HudClear
  jsr HudStrHs
  ldx #32
  jsr OldKeep
@gh: ; the ghosts: caught / the stage's, flashing for a while after a tier (the bonus stage: all caught)
  jsr HudGh
  cmp h_ghost
  beq @fl
  sta h_ghost
  ldx #32+26
  ldy #32+32
  jsr HudClear
  ldy #0
  jsr HudGh
  jsr NumStr
  lda #'/'
  sta hs,y
  iny
  lda st_total
  jsr NumStr
  lda #0
  sta hs,y
  jsr RightX
  lda #1
  sta t1
  stz t2
  lda #2
  sta t3
  jsr HudStrHs
@fl: lda tier_t
  cmp #$FFFF
  bne :+
  lda #0
  bra @f2
: lsr
  lsr
  and #1                     ; (tf >> 2) & 1: gold
@f2:
  cmp h_flash
  beq @tk
  sta h_flash
  eor #1
  clc
  adc #6                     ; palette 6 = gold (its colour 2), 7 = white
  A8
  ldx #32+26
: sta hud_pal,x
  inx
  cpx #32+32
  bne :-
  A16
  lda #1
  sta hud_mdirty
@tk: ; tickets: x000 in s
  lda tickets
  cmp h_tk
  beq @bar
  sta h_tk
  ldx #64+18
  ldy #64+23
  jsr HudClear
  lda #'X'
  sta hs
  lda tickets
  ldx #100
  jsr DivU8
  clc
  adc #'0'
  sta hs+1
  txa
  ldx #10
  jsr DivU8
  clc
  adc #'0'
  sta hs+2
  txa
  clc
  adc #'0'
  sta hs+3
  stz hs+4
  lda #146
  sta t0
  lda #2
  sta t1
  lda #1
  sta t2
  lda #2
  sta t3
  jsr HudStrHs
@bar: ; the battery bar: 60 × bat / 100
  lda bat+1
  and #$FF
  sta t0
  asl
  asl
  asl
  asl
  sec
  sbc t0
  asl
  asl                        ; × 60
  clc
  adc #50
  ldx #100
  jsr Div16
  cmp #61
  bcc :+
  lda #60
: cmp h_bar
  beq @d
  sta h_bar
  jsr HudBar
@d:
  rts

; the centre's two rows
HudCentre:
  .a16
  .i16
  ; a face drawn before: copied back (≈20 lines; drawing it is ≈120)
  lda h_phase
  asl
  tax
  lda hc_ok,x
  beq @draw
  cpx #0
  beq @cp
  jsr HcShown
  lda hz0
  cmp hc_val
  bne @draw
  lda hz1
  cmp hc_val+2
  bne @draw
@cp: jsr HcMark
  lda h_phase
  xba
  asl
  adc #.loword(hc_cache)
  tax                        ; from the face's 512
  ldy #.loword(hud_buf)+HC_C0*16
  lda #(HC_C1-HC_C0)*16-1
  phb
  mvn #^hud_buf, #^hc_cache
  ldy #.loword(hud_buf)+(32+HC_C0)*16
  lda #(HC_C1-HC_C0)*16-1
  mvn #^hud_buf, #^hc_cache
  plb
  rts
@draw:
  jsr HcDraw
  lda h_phase                ; (face 1: hs is its number now)
  beq :+
  ldx #16
  jsr OldKeep
:
  ; kept for next time
  lda h_phase
  asl
  tax
  lda #1
  sta hc_ok,x
  cpx #0
  beq :+
  jsr HcShown
  lda hz0
  sta hc_val
  lda hz1
  sta hc_val+2
: lda h_phase
  xba
  asl
  adc #.loword(hc_cache)
  tay
  ldx #.loword(hud_buf)+HC_C0*16
  lda #(HC_C1-HC_C0)*16-1
  phb
  mvn #^hc_cache, #^hud_buf
  ldx #.loword(hud_buf)+(32+HC_C0)*16
  lda #(HC_C1-HC_C0)*16-1
  mvn #^hc_cache, #^hud_buf
  plb
  rts

; HcNum: face 1 is shown and its number changed (hz0, hz1): the digits that changed, and the kept picture's row
HcNum:
  .a16
  .i16
  lda hc_ok+2
  beq @full
  lda hz0
  sta hc_val
  lda hz1
  sta hc_val+2
  lda #hc_val
  jsr BcdStr
  lda #.loword(hs)
  sta p0
  lda #^hs
  sta p0+2
  jsr StrLen
  jsr CentreX
  lda #1
  sta t1
  stz t2
  lda #2
  sta t3
  ldx #16
  jsr HudDiff
  bcs @full
  ldx #.loword(hud_buf)+(32+HC_C0)*16
  ldy #.loword(hc_cache)+512+256
  lda #(HC_C1-HC_C0)*16-1
  phb
  mvn #^hc_cache, #^hud_buf
  plb
  rts
@full:
  stz hc_ok+2
  jmp HudCentre

; OldKeep: hs → h_old+X (the string now on screen)
OldKeep:
  .a16
  .i16
  ldy #0
  A8
: lda hs,y
  sta f:h_old,x
  beq :+
  iny
  inx
  bra :-
: A16
  rts

; HudDiff: hs replaces the string at h_old+X, drawn at t0 (px) on row t1 (t2, t3 as HudStr).
; Carry set: the length changed (nothing done: the caller clears and draws it whole, then OldKeep).
; Else only the cells under the characters that changed are cleared and drawn again (with a neighbour
; each side, for the dots that cross into them: drawing ORs, so a neighbour drawn twice is unchanged).
HudDiff:
  .a16
  .i16
  txa
  sta f:hd_o
  lda t0
  sta f:hd_x
  lda #$FFFF
  sta f:hd_a
  ldy #0
@l: A8
  lda hs,y
  beq @ne
  cmp f:h_old,x
  beq @nx
  lda f:h_old,x
  beq @len
  A16
  tya
  sta f:hd_b
  lda f:hd_a
  bpl :+
  tya
  sta f:hd_a
: A8
@nx: iny
  inx
  bra @l
@len: A16
  sec
  rts
@ne: lda f:h_old,x
  bne @len
  A16
  tya
  sta f:hd_n                 ; the length
  lda f:hd_a
  bpl :+
  clc                        ; (nothing changed)
  rts
: ; the cells: (x + 8a) >> 3 .. (x + 8b + 7) >> 3
  asl
  asl
  asl
  clc
  adc t0
  lsr
  lsr
  lsr
  sta hz1
  lda t1
  xba
  lsr
  lsr
  lsr                        ; row × 32
  sta hz2
  clc
  adc hz1
  pha
  lda f:hd_b
  asl
  asl
  asl
  clc
  adc t0
  adc #7
  lsr
  lsr
  lsr
  cmp #31
  bcc :+
  lda #31
: sec
  adc hz2                    ; (+1: the end, exclusive)
  tay
  plx
  jsr HudClear
  ; the characters a−1 .. b+1, ended for the while after b+1
  lda f:hd_a
  beq :+
  dec a
: sta f:hd_a
  lda f:hd_b
  inc a
  cmp f:hd_n
  bcs :+
  inc a
: tax                        ; (the index after the last drawn)
  sta f:hd_b
  lda hs,x
  sta f:hd_s
  A8
  stz hs,x
  A16
  lda f:hd_a
  asl
  asl
  asl
  clc
  adc f:hd_x
  sta t0
  lda f:hd_a
  clc
  adc #.loword(hs)
  sta p0
  lda #^hs
  sta p0+2
  jsr HudStr
  lda f:hd_b
  tax
  lda f:hd_s
  A8
  sta hs,x
  A16
  lda f:hd_o
  tax
  jsr OldKeep
  clc
  rts

; HcShown: hz0, hz1 = max(score, hi) (BCD), the number face 1 shows
HcShown:
  .a16
  lda score+2
  cmp hi_score+2
  bcc @h
  bne @s
  lda score
  cmp hi_score
  bcc @h
@s: lda score
  sta hz0
  lda score+2
  sta hz1
  rts
@h: lda hi_score
  sta hz0
  lda hi_score+2
  sta hz1
  rts

; HcMark: rows 0-1, cells 8-23 to be sent
HcMark:
  .a16
  A8                         ; (as HudClear keeps them: cell numbers counted from row 0)
  lda hud_lo
  cmp #HC_C0
  bcc :+
  lda #HC_C0
  sta hud_lo
: lda hud_hi
  cmp #HC_C1-1
  bcs :+
  lda #HC_C1-1
  sta hud_hi
: lda hud_lo+1
  cmp #32+HC_C0
  bcc :+
  lda #32+HC_C0
  sta hud_lo+1
: lda hud_hi+1
  cmp #32+HC_C1-1
  bcs :+
  lda #32+HC_C1-1
  sta hud_hi+1
: A16
  lda #3
  tsb hud_dirty
  rts

; HudGh: A = the ghosts caught that the HUD shows (uniq; the bonus stage: caught)
HudGh:
  .a16
  lda stage
  cmp #16
  lda uniq
  bcc :+
  lda caught
: rts

; HcDraw: the face h_phase drawn into hud_buf
HcDraw:
  .a16
  .i16
  ldx #HC_C0
  ldy #HC_C1
  jsr HudClear
  ldx #32+HC_C0
  ldy #32+HC_C1
  jsr HudClear
  lda h_phase
  bne @hi
  lda stage                  ; (the bonus stage: BONUS STAGE)
  cmp #16
  bcc :+
  ldx #0
  A8
@bs: lda f:S_BONUS,x
  sta hs,x
  inx
  cpx #12
  bne @bs
  A16
  bra @row
: ; STAGE n (ROUND-n from the 2nd round)
  ldx #0
  A8
: lda f:S_STAGE,x
  sta hs,x
  inx
  cpx #6
  bne :-
  A16
  ldy #6
  lda round
  cmp #2
  bcc :+
  jsr NumStr
  lda #'-'
  sta hs,y
  iny
: lda stage
  inc a
  jsr NumStr
  lda #0
  sta hs,y
@row: stz t1
  jsr CentreRow
  ; the name
  ldy #57
  lda [hdr],y
  sta p0
  iny
  lda [hdr],y
  sta p0+1
  jsr StrLen
  jsr CentreX
  lda #1
  sta t1
  stz t2
  lda #2
  sta t3
  jmp HudStr
@hi: ldx #0
  A8
: lda f:S_HISC,x
  sta hs,x
  inx
  cpx #9
  bne :-
  A16
  stz t1
  jsr CentreRow
  ; max(score, hi)
  lda score+2
  cmp hi_score+2
  bcc @h
  bne @s
  lda score
  cmp hi_score
  bcc @h
@s: lda #score
  bra @v
@h: lda #hi_score
@v: jsr BcdStr
  lda #1
  sta t1
  ; (fall into CentreRow)
; CentreRow: hs, centred at 128 on row t1, colour 2
CentreRow:
  .a16
  lda #.loword(hs)
  sta p0
  lda #^hs
  sta p0+2
  jsr StrLen
  jsr CentreX
  stz t2
  lda #2
  sta t3
  jmp HudStr

; t0 = 128 − (n × 8 − 1) / 2 for n = A characters
CentreX:
  .a16
  asl
  asl
  asl
  dec a
  lsr
  eor #$FFFF
  sec
  adc #128
  sta t0
  rts
; t0 = 249 − (length of hs) × 8 (right-aligned to 248)
RightX:
  .a16
  lda #.loword(hs)
  sta p0
  lda #^hs
  sta p0+2
  jsr StrLen
  asl
  asl
  asl
  eor #$FFFF
  sec
  adc #249
  sta t0
  rts
; A = length of the string at p0
StrLen:
  .a16
  ldy #0
: lda [p0],y
  and #$FF
  beq :+
  iny
  bra :-
: tya
  rts

; hs = the BCD number at (A, direct… low RAM), 6 digits at least (D.num)
BcdStr:
  .a16
  .i16
  sta hz0
  ldy #0                     ; digit index from the top (8 digits)
  ldx #0                     ; output
@d: tya
  lsr
  eor #3                     ; byte 3 first
  clc
  adc hz0
  sta hz1
  lda (hz1)
  and #$FF
  sta hz2
  tya
  and #1
  bne :+
  lda hz2
  lsr
  lsr
  lsr
  lsr
  bra @g
: lda hz2
  and #$0F
@g: cpx #0
  bne @put
  cmp #0
  bne @put
  cpy #2                     ; leading zeros only before the last 6
  bcc @nx
@put: clc
  adc #'0'
  A8
  sta hs,x
  A16
  inx
@nx: iny
  cpy #8
  bne @d
  A8
  stz hs,x
  A16
  rts

; NumStr: A (0-999) → hs from Y on, no leading zeros; Y = after it
NumStr:
  .a16
  .i16
  cmp #100
  bcc @lt
  phy
  ldx #100
  jsr DivU8
  ply
  jsr @dig
  txa
  phy
  ldx #10
  jsr DivU8
  ply
  jsr @dig
  txa
  bra @dig
@lt: cmp #10
  bcc @dig
  phy
  ldx #10
  jsr DivU8
  ply
  jsr @dig
  txa
@dig: clc
  adc #'0'
  A8
  sta hs,y
  A16
  iny
  rts

; Div16: A / X (X < 256 or so) → A quotient, X remainder (A any 16-bit)
Div16:
  .a16
  .i16
  cpx #256                   ; (a divisor under 256: the hardware's)
  bcs :+
  jmp DivU8
: stx hz2
  ldx #0
  stx hz3
  ldx #16
  sta hz1
  lda #0
@l: asl hz1
  rol
  cmp hz2
  bcc :+
  sbc hz2
  inc hz1
: dex
  bne @l
  tax
  lda hz1
  rts

; HudMark: cells X .. Y−1 (0-95, one row) to be sent
HudMark:
  .a16
  .i16
  sty hz0
  txa
  lsr
  lsr
  lsr
  lsr
  lsr
  tay                        ; row
  txa
  A8
  cmp hud_lo,y
  bcs :+
  sta hud_lo,y
: lda hz0
  dec a
  cmp hud_hi,y
  bcc :+
  sta hud_hi,y
: A16
  rts

; HudClear: cells X .. Y−1 (0-95) cleared, their row marked
HudClear:
  .a16
  .i16
  sty hz0
  phx
  txa
  lsr
  lsr
  lsr
  lsr
  lsr
  tay                        ; row
  txa
  A8
  cmp hud_lo,y
  bcs :+
  sta hud_lo,y
: lda hz0
  dec a
  cmp hud_hi,y
  bcc :+
  sta hud_hi,y
: A16
  plx
  txa
  asl
  asl
  asl
  asl
  tax
  lda hz0
  asl
  asl
  asl
  asl
  sta hz0
  lda #0
: sta f:hud_buf,x
  inx
  inx
  cpx hz0
  bne :-
  rts

HudStrHs:
  .a16
  lda #.loword(hs)
  sta p0
  lda #^hs
  sta p0+2
  jmp HudStr
; HudStrP: A = string (low), X = bank
HudStrP:
  .a16
  sta p0
  stx p0+2
; HudStr: t0 = x (px), t1 = row (0-2), t2 = y in the row (0-1), t3 = colour (1-3), p0 = the string (0-ended)
HudStr:
  .a16
  .i16
  lda t1
  asl
  tax
  lda BIT_TAB,x
  tsb hud_dirty
  ldy #0
@c: lda [p0],y
  and #$FF
  bne :+
  rts
: phy
  cmp #128
  bcs :+
  sec
  sbc #32
  bra @g
: sec
  sbc #64
@g: asl
  asl
  asl
  sta t4                     ; the glyph's rows in FONT7
  lda t0
  cmp #256
  bcc :+
  jmp @skip
: and #7
  sta t6                     ; shift
  lda t0
  lsr
  lsr
  lsr
  sta t5                     ; cell column
  lda t1
  asl
  asl
  asl
  asl
  asl
  clc
  adc t5
  asl
  asl
  asl
  asl
  sta hz0
  lda t2
  asl
  clc
  adc hz0
  tax                        ; byte in hud_buf
  lda #7
  sta hz1                    ; rows
  lda t6
  xba
  sta hz3                    ; (the shift × 256)
@r: phx
  ldx t4
  lda f:FONT7,x
  and #$FF
  ora hz3
  asl
  tax
  lda f:hud_sht,x            ; the row's dots shifted: high byte this cell, low byte the next
  plx
  sta hz2
  A8
  lda t3
  lsr
  bcc :+
  lda hz2+1
  ora f:hud_buf,x
  sta f:hud_buf,x
: lda t3
  and #2
  beq :+
  lda hz2+1
  ora f:hud_buf+1,x
  sta f:hud_buf+1,x
: lda t5
  cmp #31
  bcs @nr
  lda t3
  lsr
  bcc :+
  lda hz2
  ora f:hud_buf+16,x
  sta f:hud_buf+16,x
: lda t3
  and #2
  beq @nr
  lda hz2
  ora f:hud_buf+17,x
  sta f:hud_buf+17,x
@nr: A16
  inx
  inx
  inc t4
  dec hz1
  bne @r
@skip:
  lda t0
  clc
  adc #8
  sta t0
  ply
  iny
  jmp @c

; ---- the battery bar (bottom row, cells 8-16): frame '1' 64-125 × 7, inside '2', the fill, the cap, the ticks ----
; HudBar: the empty and the full pictures (drawn at the stage's start) put together at column 65 + h_bar (≈5 lines;
; drawing it was ≈100, and with the light on the bar moves every few frames)
HudBar:
  .a16
  .i16
  lda h_bar
  clc
  adc #65
  sta hz2                    ; the first column not filled
  ; only the cells between it and the last one (all 9 the first time)
  lda f:hb_px
  bne :+
  lda #64
  sta t4
  lda #136
  sta t6
  bra @r
: cmp hz2
  bcc :+
  sta t6
  lda hz2
  sta t4
  bra @k
: sta t4
  lda hz2
  sta t6
@k: lda t4                   ; [lo, hi) → whole cells
  and #$FFF8
  sta t4
  lda t6
  dec a
  ora #7
  inc a
  sta t6
@r: lda hz2
  sta f:hb_px
  lda t6
  sec
  sbc #64
  lsr
  lsr
  lsr
  clc
  adc #72
  tay
  lda t4
  sec
  sbc #64
  lsr
  lsr
  lsr
  pha
  clc
  adc #72
  tax
  jsr HudMark
  pla
  asl
  asl
  asl
  asl
  tax                        ; the first cell's bytes
  lda t4
  sta hz1                    ; the cell's x
@c: lda hz1
  clc
  adc #8
  cmp hz2
  bcc @f
  beq @f
  lda hz1
  cmp hz2
  bcs @e
  lda hz2
  sec
  sbc hz1
  asl
  tay
  lda MIXM,y
  sta hz0
  eor #$FFFF
  sta hz3
  ldy #8
: lda f:hb_f,x
  and hz0
  sta t5
  lda f:hb_e,x
  and hz3
  ora t5
  sta f:hud_buf+72*16,x
  inx
  inx
  dey
  bne :-
  bra @nx
@f: ldy #8
: lda f:hb_f,x
  sta f:hud_buf+72*16,x
  inx
  inx
  dey
  bne :-
  bra @nx
@e: ldy #8
: lda f:hb_e,x
  sta f:hud_buf+72*16,x
  inx
  inx
  dey
  bne :-
@nx: lda hz1
  clc
  adc #8
  sta hz1
  cmp t6
  bcc @c
  rts
MIXM: .word 0, $8080, $C0C0, $E0E0, $F0F0, $F8F8, $FCFC, $FEFE

HudBarDraw:
  .a16
  .i16
  ldx #64+8
  ldy #64+17
  jsr HudClear
  ; rect (x, y, w, h, colour) in the bottom row, y from the row's top (the text is a line down)
  lda #64
  ldx #1
  ldy #62
  sty hz3
  ldy #7
  lda #1
  sta t3
  lda #64
  jsr HudRect
  lda #2
  sta t3
  lda #60
  sta hz3
  ldx #2
  ldy #5
  lda #65
  jsr HudRect
  lda h_bar
  beq :+
  sta hz3
  lda #3
  sta t3
  ldx #2
  ldy #5
  lda #65
  jsr HudRect
: lda #1
  sta t3
  lda #2
  sta hz3
  ldx #3
  ldy #3
  lda #126
  jsr HudRect
  lda #74
@t: pha
  lda #1
  sta hz3
  ldx #2
  ldy #5
  pla
  pha
  jsr HudRect
  pla
  clc
  adc #10
  cmp #125
  bcc @t
  rts

; HudRect: A = x, X = top line (in the bottom row), Y = lines, hz3 = width, t3 = colour: those pixels set to it,
; a cell at a time (a mask of the columns it covers)
HudRect:
  .a16
  .i16
  sta t0
  stx t1
  sty t2
  clc
  adc hz3
  dec a
  sta hz2                    ; the last column
  lda t0
  lsr
  lsr
  lsr
  sta t4                     ; cell
@cell:
  lda #$FF
  sta hz0
  lda t0
  lsr
  lsr
  lsr
  cmp t4
  bne :+
  lda t0
  and #7
  tay
  lda LMASK,y
  and hz0
  sta hz0
: lda hz2
  lsr
  lsr
  lsr
  cmp t4
  bne :+
  lda hz2
  and #7
  tay
  lda RMASK,y
  and hz0
  sta hz0
: lda hz0
  and #$FF
  sta hz0
  eor #$FFFF
  sta hz1                    ; keep
  lda t4
  clc
  adc #64
  asl
  asl
  asl
  asl
  sta t5
  lda t1
  asl
  clc
  adc t5
  tax
  ldy t2
  A8
@ln: lda f:hud_buf,x
  and hz1
  sta t5
  lda t3
  lsr
  bcc :+
  lda hz0
  tsb t5
: lda t5
  sta f:hud_buf,x
  lda f:hud_buf+1,x
  and hz1
  sta t5
  lda t3
  and #2
  beq :+
  lda hz0
  tsb t5
: lda t5
  sta f:hud_buf+1,x
  inx
  inx
  dey
  bne @ln
  A16
  inc t4
  lda t4
  asl
  asl
  asl
  cmp hz2
  bcc :+
  beq :+
  rts
: jmp @cell
LMASK: .byte $FF, $7F, $3F, $1F, $0F, $07, $03, $01
RMASK: .byte $80, $C0, $E0, $F0, $F8, $FC, $FE, $FF
BITS8: .byte $80, $40, $20, $10, 8, 4, 2, 1

S_1UP: .byte "1UP", 0
S_CLOCK: .byte 128+65-64, 0
S_GHOST: .byte 128+66-64, 0
S_BATT: .byte "BATTERY", 0
S_STAGE: .byte "STAGE "
S_HISC: .byte "HI-SCORE", 0
S_BONUS: .byte "BONUS STAGE", 0
