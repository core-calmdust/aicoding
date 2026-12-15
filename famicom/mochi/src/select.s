; PETTANTAN! (Famicom) — the mode select, as the arcade version draws it since 12-13 (bitbox/games/mochi/select.js +
; bitbox/js/modesel.js; こあ2 2026-12-13「コンソール版：難易度選択をアーケード基準に容量的に可能であったら」): a
; moon-viewing night on the veranda. The modes are lacquer plaques, the chosen one washi with the King's seal (its stars,
; the tutorial's book) and a sheen running across it; Tsukimi hops from plaque to plaque; the round moon window shows a
; little scene of each mode behind shoji that shut and open when the choice changes, Kurobane perched on top; the
; ribbon under the window names the mode, with its best score (the tutorial: NEW! / CLEARED!). Choosing slams the GO
; seal down with sparks, the other plaques fade into the night, Kurobane flies off and the screen goes dark.
; The picture is tools/modesel.py's (PIC_SELECT; the art drawn by the arcade's own helpers, tools/modesel-art.js);
; its tables (the parts rewritten: washi rows, attributes, ribbon, shoji states) and sprites are src/gen/modesel.inc.
; The scenes' sprites are drawn behind the background where they cross the window's edge (its sky is colour 0, the
; ring and the night are not: the circle clips them) and in front over the moon; while the shoji are not open, behind.
.segment "WRAM"
MS_QS = 36                 ; a queue of run lists: current (2), head, tail (bytes 0..30), 16 list pointers
ms_qs:    .res MS_QS * 2   ; A: plaques, attributes, the ribbon (first); B: the shoji and their marks
ms_wait:  .res 1           ; queue B waits this many frames
ms_shp:   .res 1           ; a shoji sequence: 1 queued, not yet shut; 2 past the scene's change; 0 none
ms_shut:  .res 1           ; the shoji are not open
ms_since: .res 1           ; frames since the choice moved (255: long ago)
ms_oldsel: .res 1          ; the plaque shown washi (the last choice queued)
ms_show:  .res 1           ; the scene in the window
ms_go:    .res 1           ; frames since GO (0: choosing)
ms_px:    .res 3           ; the scene's x: fraction, x, 9th bit
ms_c50:   .res 1
ms_c60:   .res 1
ms_sh:    .res 1           ; the sheen's 100-frame cycle
ms_pri0:  .res 1           ; ms_draw: 0 in front, $20 behind, $FF by the window's circle
ms_wf2:   .res 1
ms_ys:    .res 1           ; ms_draw's saved y index
ms_digl:  .res 10          ; the best score: row, column, 6, digit tiles, $FF
ms_pal0:  .res 32          ; the palettes as loaded (GO fades from them)
ms_xo:    .res 1           ; ms_draw: dots to the left (a plaque sliding in), 0 none
; coming in: the splits of the next frame (copied to the IRQ's bd_* once this frame's have run: ms_splits)
sl_lat:   .res 8
sl_hi:    .res 6
sl_y:     .res 6
sl_x:     .res 6
sl_lo:    .res 6
sl_r2:    .res 6
sl_r3:    .res 6
sl_n:     .res 1           ; the splits this frame (the IRQ's bd_i reaches it after the last)
sl_livn:  .res 1           ; the same of the list the IRQ runs now
sl_prev:  .res 1
ms_ox:    .res 4           ; each plaque's offset to the left (0 in place; 255: not yet on the screen)
ms_rev:   .res 215         ; the window, the ribbon, the line under it and the grass, kept back until the plaques are in

.segment "SCREENS"
.include "gen/modesel.inc"
MS_GOLEN = 50
MS_IN = 37                 ; frames of coming in (no choosing before: the plaques slide, the window comes up)
MS_REV0 = 30               ; the window's rows from its foot up, 2 a frame, from here (the plaques over it are in)
MS_KB_IN = 36              ; Kurobane lands on the window
MS_QA = 0
MS_QB = MS_QS

select_enter:
  lda #M_SELECT
  sta g_mode
  jsr scr_off
  ; vertical mirroring before anything is written (ms_hide fills $2400, the second table): on the way back from the
  ; tutorial its caption band (irq_on bit 7) had left the play screen's horizontal mirroring on, where $2400 is the
  ; first table again, and the night covered the plaques (こあ2 2026-12-15「チュートリアルをクリアして難易度選択に戻ると」)
  lda #0
  sta irq_on
  lda #$A0
  sta VRC_CTRL
  ldx #PIC_SELECT
  jsr pic_load
  ; the row: on the way back from the tutorial its own (tu_ret); someone who has never played nor done the tutorial
  ; starts on TUTORIAL; else the last mode played
  lda tu_ret
  beq :+
  ldx #0
  stx tu_ret
  sec
  sbc #1
  bcs @sel
: lda sv_plays
  ora sv_tut
  bne :+
  lda #3
  bne @sel
: lda sv_gm
  cmp #3
  bcc @sel
  lda #1
@sel:
  sta sel
  sta ms_oldsel
  sta ms_show
  lda #CHR_SELSPR
  sta chr_bank+4
  lda #CHR_R5 + TGF_FLY0
  sta chr_bank+5
  lda #CHR_R6
  sta chr_bank+6
  lda #CHR_R7
  sta chr_bank+7
  ldx #31
: lda pal_buf,x
  sta ms_pal0,x
  dex
  bpl :-
  lda #0
  ldx #MS_QS * 2 - 1
: sta ms_qs,x
  dex
  bpl :-
  sta g_t
  sta g_t+1
  sta ms_go
  sta ms_wait
  sta ms_sh
  sta ms_c50
  sta ms_c60
  sta ms_shp
  lda #255
  sta ms_since
  lda #1
  sta ms_shut
  jsr ms_scene_start
  ; the chosen plaque washi, its attributes, the ribbon, the shoji shut (written now: rendering is off)
  jsr ms_queue_choice
  ldx #2
  jsr ms_push_sho
  jsr ms_pump
  jsr vb_flush
  ; coming in: keep back what is under the plaques' slides (the window, the ribbon, the grass), the second nametable
  ; the night, the splits of frame 0
  jsr ms_hide
  lda #0
  sta ms_xo
  sta sl_livn
  jsr ms_build
  jsr ms_copy
  lda #IRQ_LIST
  sta irq_on
  jmp scr_on

; ---- the run lists: [row, column, n, tiles] ... $FF; rows 30-31 are the attributes. Codes in place of a row:
; $FE the scene changes (the shoji are shut), $FD n wait n frames, $FC the shoji are open, $FB they start to shut
ms_push:                   ; X = queue (MS_QA / MS_QB), A / Y = the list
  sta t0
  sty t1
  txa
  clc
  adc ms_qs+3,x
  tay
  lda t0
  sta ms_qs+4,y
  lda t1
  sta ms_qs+5,y
  lda ms_qs+3,x
  clc
  adc #2
  and #31
  sta ms_qs+3,x
  rts
ms_push_sho:               ; X = shoji state (0 open, 1 half, 2 shut) into queue B
  lda ms_sho_lo,x
  ldy ms_sho_hi,x
  ldx #MS_QB
  jmp ms_push
ms_seq_close: .byte $FB, $FF
ms_seq_mid:   .byte $FE, $FD, 5, $FF
ms_seq_end:   .byte $FC, $FF

; the choice's lists: the old washi back to lacquer, the attributes, the new washi, the ribbon, the best / NEW!
ms_queue_choice:
  ldx ms_oldsel
  cpx sel
  beq :+
  lda ms_lacq_lo,x
  ldy ms_lacq_hi,x
  ldx #MS_QA
  jsr ms_push
: ldx sel
  stx ms_oldsel
  lda ms_atr_lo,x
  ldy ms_atr_hi,x
  ldx #MS_QA
  jsr ms_push
  ldx sel
  lda ms_washi_lo,x
  ldy ms_washi_hi,x
  ldx #MS_QA
  jsr ms_push
  ldx sel
  lda ms_under_lo,x
  ldy ms_under_hi,x
  ldx #MS_QA
  jsr ms_push
  lda sel
  cmp #3
  bne @dig
  lda sv_tut
  beq @r
  lda ms_newl_lo+2         ; CLEARED!
  ldy ms_newl_hi+2
  ldx #MS_QA
  jmp ms_push
@dig:
  jsr best_of              ; sc_dig[0..5] (A = mode)
  lda #MS_DIGR
  sta ms_digl
  lda #MS_DIGC
  sta ms_digl+1
  lda #6
  sta ms_digl+2
  ldx #0
: ldy sc_dig,x
  lda ms_dig,y
  sta ms_digl+3,x
  inx
  cpx #6
  bne :-
  lda #$FF
  sta ms_digl+9
  lda #<ms_digl
  ldy #>ms_digl
  ldx #MS_QA
  jmp ms_push
@r:
  rts

; ms_pump: the lists' entries into the VRAM queue, as many as this frame's vblank holds (all of them while rendering
; is off): queue A first, then B
ms_pump:
  ldx #MS_QA
  jsr ms_runq
  bcs @r
  lda ms_wait
  beq :+
  dec ms_wait
  rts
: ldx #MS_QB
  jmp ms_runq
@r:
  rts
ms_runq:                   ; X = queue; C set: stopped (no room, or a wait)
@next:
  lda ms_qs+1,x
  bne @run
  lda ms_qs+2,x
  cmp ms_qs+3,x
  beq @empty
  stx t0
  clc
  adc t0
  tay
  lda ms_qs+4,y
  sta ms_qs,x
  lda ms_qs+5,y
  sta ms_qs+1,x
  lda ms_qs+2,x
  clc
  adc #2
  and #31
  sta ms_qs+2,x
@run:
  lda ms_qs,x
  sta ptr2
  lda ms_qs+1,x
  sta ptr2+1
  stx t1
  jsr ms_list
  ldx t1
  pha
  lda ptr2
  sta ms_qs,x
  lda ptr2+1
  sta ms_qs+1,x
  pla
  bne @stop
  sta ms_qs+1,x            ; (A = 0: the list is done)
  beq @next
@empty:
  clc
  rts
@stop:
  sec
  rts
ms_list:                   ; ptr2 = the list's next entry; A = 0 done, 1 stopped
@e:
  ldy #0
  lda (ptr2),y
  cmp #$FB
  bcc @cells
  cmp #$FF
  bne :+
  lda #0
  rts
: cmp #$FD
  bne :+
  iny
  lda (ptr2),y
  sta ms_wait
  lda #2
  jsr ms_adv
  lda #1
  rts
: cmp #$FE
  bne :+
  lda sel                  ; shut: the scene of the choice now
  sta ms_show
  jsr ms_scene_start
  lda #2
  sta ms_shp
  bne @one
: cmp #$FC
  bne :+
  lda #0
  sta ms_shp
  sta ms_shut
  beq @one
: lda #1                   ; $FB
  sta ms_shut
@one:
  lda #1
  jsr ms_adv
  jmp @e
@cells:
  sta t2                   ; row
  ldy #2
  lda (ptr2),y
  sta t3                   ; n
  bit nmi_mode
  bpl @go
  jsr vb_free
  sec
  sbc #VB_ENTRY
  bcc @full
  cmp t3
  bcc @full
@go:
  lda t2
  lsr
  lsr
  lsr
  ora #$20
  sta ptr+1
  lda t2
  and #7
  asl
  asl
  asl
  asl
  asl
  ldy #1
  ora (ptr2),y
  sta ptr
  lda t3
  sta t4
  ldy #0
  jsr vb_open
  ldy #3
: lda (ptr2),y
  sta vbuf,x
  inx
  iny
  dec t4
  bne :-
  tya
  jsr ms_adv
  jmp @e
@full:
  lda #1
  rts
ms_adv:
  clc
  adc ptr2
  sta ptr2
  bcc :+
  inc ptr2+1
: rts

; ---------------- a frame ----------------
select_step:
  inc g_t
  bne :+
  inc g_t+1
: lda ms_since
  cmp #255
  beq :+
  inc ms_since
: lda ms_go
  beq @input
  ; GO: the seal, the fades; A / START again skips it
  inc ms_go
  lda ms_go
  cmp #MS_GOLEN
  bcs @start
  cmp #11
  bcc :+
  lda pad_new
  and #BTN_A|BTN_ST
  bne @start
: jsr ms_gofade
  jmp @draw
@start:
  lda sel
  cmp #3
  bne :+
  lda #<tut_start          ; TUTORIAL (tut.s)
  sta far_ptr
  lda #>tut_start
  sta far_ptr+1
  lda #5
  jmp far_call
: sta sv_gm
  inc sv_plays
  bne :+
  dec sv_plays
: jsr save_write
  lda sel
  sta t0
  GAMECALL game_new_a
  jmp opening_enter
@input:
  ; coming in: the window's rows come back from its foot up; no choosing yet
  lda g_t+1
  bne @live
  lda g_t
  cmp #MS_IN
  bcs :+
  jsr ms_reveal
  jmp @draw
  ; the shoji open a moment after the window is up
: cmp #MS_IN + 3
  bne @live
  jsr ms_open_seq
@live:
  lda pad_new
  and #BTN_U|BTN_L
  beq :+
  ldx sel
  dex
  bpl @set
  ldx #3
  bne @set
: lda pad_new
  and #BTN_D|BTN_R|BTN_SEL
  beq @nomove
  ldx sel
  inx
  cpx #4
  bcc @set
  ldx #0
@set:
  stx sel
  lda #0
  sta ms_since
  lda #SFX_MOVE
  jsr sfx
  jsr ms_queue_choice
  ; the shoji shut and open again (the scene changes when they meet), unless they are already on their way to shut
  lda ms_shp
  cmp #1
  beq @nomove
  lda #1
  sta ms_shp
  lda #<ms_seq_close
  ldy #>ms_seq_close
  ldx #MS_QB
  jsr ms_push
  ldx #1
  jsr ms_push_sho
  ldx #2
  jsr ms_push_sho
  lda #<ms_seq_mid
  ldy #>ms_seq_mid
  ldx #MS_QB
  jsr ms_push
  jsr ms_open_seq
@nomove:
  lda pad_new
  and #BTN_A|BTN_ST
  beq @draw
  lda #SFX_SELECT
  jsr sfx
  lda #1
  sta ms_go
@draw:
  jsr ms_nudge
  jsr ms_pump
  jsr ms_sprites
  jmp ms_splits
ms_nudge:                  ; the hint's arrows a dot out and back, every 16 frames (modesel.js hint)
  lda ms_go
  bne :+
  lda g_t
  and #15
  bne :+
  lda g_t
  lsr
  lsr
  lsr
  lsr
  and #1
  tax
  lda ms_nud_lo,x
  ldy ms_nud_hi,x
  ldx #MS_QA
  jmp ms_push
: rts
;---- coming in (select.js: the title drops, the plaques slide in one by one; the moon window comes up). The
; plaques slide as bands of the screen scrolled each its own way (IRQ_LIST, core.s): a split at each plaque's top
; outline (lines 31 + 48 i), x = its offset (the second nametable, all night, past the screen's right); the title's
; rows scrolled up by its drop, the night of the second nametable under them. Nothing else may share a band's lines
; while it slides, so the window, the ribbon and the grass are kept back (ms_hide) and come back once the plaques
; over them are in, the window from its foot up (ms_reveal).
MS_HIDE_ROWS: .byte 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 18, 19, 21, 26, 27
MS_HIDE_LAST: .byte 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1   ; a frame's step ends after it
MS_HIDE_OFS:  .byte 0, 27, 54, 81, 108, 135, 175 ; each step's list in ms_rev (13 bytes a row, $FF after a step)
MS_HIDE_COL = 22                                 ; columns 22-31 (21 is the plaques' right edge)
MS_NIGHT = $13                                   ; the night's tile (in the banks shared by both halves)
ms_hide:                   ; rendering off: the kept-back rows into ms_rev as run lists, the night in their place
  lda ppu_ctrl
  and #%11111011
  sta PPUCTRL
  ldx #0                   ; X: the row's index, Y: ms_rev
  ldy #0
@row:
  stx t2
  lda MS_HIDE_ROWS,x
  sta ms_rev,y
  sta t0
  iny
  lda #MS_HIDE_COL
  sta ms_rev,y
  iny
  lda #10
  sta ms_rev,y
  iny
  lda t0                   ; t1, t0: its PPU address
  lsr
  lsr
  lsr
  ora #$20
  sta t1
  lda t0
  asl
  asl
  asl
  asl
  asl
  ora #MS_HIDE_COL
  sta t0
  bit PPUSTATUS
  lda t1
  sta PPUADDR
  lda t0
  sta PPUADDR
  lda PPUDATA              ; (the read buffer)
  ldx #10
: lda PPUDATA
  sta ms_rev,y
  iny
  dex
  bne :-
  lda t1
  sta PPUADDR
  lda t0
  sta PPUADDR
  lda #MS_NIGHT
  ldx #10
: sta PPUDATA
  dex
  bne :-
  ldx t2
  lda MS_HIDE_LAST,x
  beq :+
  lda #$FF
  sta ms_rev,y
  iny
: inx
  cpx #16
  bne @row
  ; the second nametable: the night everywhere
  bit PPUSTATUS
  lda #$24
  sta PPUADDR
  lda #0
  sta PPUADDR
  lda #MS_NIGHT
  ldx #0
  ldy #4
: sta PPUDATA
  inx
  bne :-
  dey
  bne :-
  rts
ms_reveal:                 ; frames MS_REV0.. : the next step of the kept-back rows into queue A
  lda g_t
  sec
  sbc #MS_REV0
  bcc :+
  cmp #7
  bcs :+
  tax
  lda MS_HIDE_OFS,x
  clc
  adc #<ms_rev
  pha
  lda #>ms_rev
  adc #0
  tay
  pla
  ldx #MS_QA
  jmp ms_push
: rts

; ms_build: the splits for frame g_t into sl_* (and each plaque's offset, ms_ox; scroll_y = the title's drop)
ms_build:
  lda g_t
  cmp #16
  bcc :+
  lda #16
: tax
  lda ms_tdrop,x
  sta scroll_y
  lda #0
  sta sl_n
  lda #(256 - SPLIT_LEAD) & 255
  sta sl_prev
  ; the title's rows scrolled up by the drop: under them the night (the second nametable) down to the first plaque
  lda scroll_y
  cmp #2
  bcc @plaques
  lda #MS_Y0 - 1
  sec
  sbc scroll_y
  sta t0                   ; the line
  lda #1
  sta t1                   ; the nametable
  lda #0
  sta t2                   ; x
  sta t3                   ; R2-R3: 0 above the split, 1 below
  jsr ms_split
@plaques:
  ldx #0
@p:
  stx t5
  ; the plaque's offset: ms_slide[t - 4 - 5i] (before it: not on the screen, 16 on: in place)
  txa
  asl
  asl
  adc t5
  adc #4
  sta t0
  lda g_t
  sec
  sbc t0
  bcs :+
  lda #255
  sta ms_ox,x
  lda #1                   ; (not yet: the second nametable)
  sta t1
  lda #0
  sta t2
  beq @put
: cmp #16
  bcc :+
  lda #16
: tay
  lda ms_slide,y
  sta ms_ox,x
  sta t2
  lda #0
  sta t1
@put:
  lda ms_ply,x
  sec
  sbc #1                   ; (its outline is a line above it)
  sta t0
  txa
  lsr                      ; plaques 2-3 under the CHR split
  sta t3
  jsr ms_split
  ldx t5
  inx
  cpx #4
  bne @p
  ; the rest as it is (x 0, the frame's own top: the IRQ puts t back there after this one)
  lda #MS_Y0 + MS_PITCH * 3 + MS_CH + 1
  sta t0
  lda #0
  sta t1
  sta t2
  lda #1
  sta t3
  jsr ms_split
  ldx sl_n
  lda #0
  sta sl_lat,x
  sta sl_lat+1,x
  rts
ms_split:                  ; a split at line t0 (its first line): nametable t1, x t2, y = t0; t3 the CHR half
  ldx sl_n
  lda t0
  sec
  sbc #1                   ; the IRQ's line: the one above
  sta t4
  lda sl_prev              ; latch = 256 - (line - previous)
  sec
  sbc t4
  sta sl_lat,x
  lda t4
  sta sl_prev
  lda t1                   ; $2006 high: nametable, coarse y's top bits (y >> 6)
  asl
  asl
  sta t4
  lda t0
  asl
  rol
  rol
  and #3
  ora t4
  sta sl_hi,x
  lda t0
  sta sl_y,x
  lda t2
  sta sl_x,x
  lda t0                   ; $2006 low: coarse y's low bits, coarse x
  and #$38
  asl
  asl
  sta t4
  lda t2
  lsr
  lsr
  lsr
  ora t4
  sta sl_lo,x
  ldy t3
  lda chr_bank+2
  sta sl_r2,x
  lda chr_bank+3
  sta sl_r3,x
  cpy #0
  beq :+
  lda irq_bank+2
  sta sl_r2,x
  lda irq_bank+3
  sta sl_r3,x
: inc sl_n
  rts
ms_copy:                   ; sl_* to the IRQ's list
  ldx #7
: lda sl_lat,x
  sta bd_lat,x
  dex
  bpl :-
  ldx #5
: lda sl_hi,x
  sta bd_hi,x
  lda sl_y,x
  sta bd_y,x
  lda sl_x,x
  sta bd_x,x
  lda sl_lo,x
  sta bd_lo,x
  lda sl_r2,x
  sta bd_r2,x
  lda sl_r3,x
  sta bd_r3,x
  dex
  bpl :-
  lda sl_n
  sta sl_livn
  rts
ms_splits:                 ; (each frame, last) the next frame's splits, put in once this frame's have all run
  lda g_t+1
  bne @off
  lda g_t
  cmp #MS_IN
  bcs @off
  jsr ms_build
  jsr ms_sync
  jmp ms_copy
@off:                      ; in: the picture's one split again, the screen's top as it is
  lda irq_on
  cmp #IRQ_LIST
  bne :++
  jsr ms_sync
  lda #1
  sta irq_on
  lda #0
  sta scroll_y
  ldx #3
: sta ms_ox,x
  dex
  bpl :-
: rts
ms_sync:                   ; wait until this frame's splits have run (rendering on, the list's IRQs)
  lda irq_on
  cmp #IRQ_LIST
  bne :++
  lda ppu_mask
  and #$18
  beq :++
: lda bd_i
  cmp sl_livn
  bcc :-
: rts

ms_open_seq:
  lda #2
  cmp ms_shp
  bcc :+
  sta ms_shp               ; (the opening at the start: past the change already)
: ldx #1
  jsr ms_push_sho
  ldx #0
  jsr ms_push_sho
  lda #<ms_seq_end
  ldy #>ms_seq_end
  ldx #MS_QB
  jmp ms_push

; GO: the other plaques fade into the night (palette 0's plaque colours to the night's), then everything to black
ms_gofade:
  lda ms_go
  cmp #4
  bne :+
  lda ms_pal0+1
  sta ms_pal0+2
  lda #$00
  sta ms_pal0+3
  bne @copy
: cmp #7
  bne :+
  lda ms_pal0+1
  sta ms_pal0+3
  bne @copy
: cmp #30
  bcc @r
  and #3
  bne @r
  lda ms_go                ; 32, 36, 40, 44: a step darker each
  sec
  sbc #28
  asl
  asl
  and #$F0
  sta t0                   ; $10 .. $40
  ldx #31
: lda ms_pal0,x
  sec
  sbc t0
  bcc @blk
  sta t1
  and #$0F
  cmp #$0D
  bcs @blk
  lda t1
  bcc @put
@blk:
  lda #$0F
@put:
  sta pal_buf,x
  dex
  bpl :-
  lda #1
  sta pal_dirty
@r:
  rts
@copy:
  ldx #31
: lda ms_pal0,x
  sta pal_buf,x
  dex
  bpl :-
  lda #1
  sta pal_dirty
  rts

; ---------------- sprites ----------------
ms_ply: .byte MS_Y0, MS_Y0 + MS_PITCH, MS_Y0 + MS_PITCH * 2, MS_Y0 + MS_PITCH * 3
; ms_draw: ptr = picture (width, then dx dy tile attr ... $80), ms_x / ms_y its top-left (8-bit; past the right or the
; bottom: not drawn), ms_flip, ms_pri0 (0 in front, $20 behind, $FF by the window's circle)
ms_draw:
  ldy #0
  lda (ptr),y
  sec
  sbc #8
  sta ms_wf2
  iny
  ldx oam_i
@cell:
  lda (ptr),y              ; dx
  cmp #$80
  beq @done
  bit ms_flip
  bvc :+
  eor #$FF
  sec
  adc ms_wf2
: clc
  adc ms_x
  bcs @skip3
  sec
  sbc ms_xo
  bcc @skip3
  sta t3
  iny
  lda (ptr),y              ; dy
  clc
  adc ms_y
  bcs @skip2
  cmp #239
  bcs @skip2
  sta t4
  iny
  lda (ptr),y
  sta t5
  iny
  lda (ptr),y
  eor ms_flip
  sta t6
  iny
  lda ms_pri0
  bpl :+
  jsr ms_inside
: ora t6
  sta oam+2,x
  lda t3
  sta oam+3,x
  lda t4
  sec
  sbc #1
  sta oam+0,x
  lda t5
  sta oam+1,x
  inx
  inx
  inx
  inx
  jmp @cell
@skip3:
  iny
@skip2:
  iny
  iny
  iny
  jmp @cell
@done:
  stx oam_i
  rts
ms_inside:                 ; the cell at t3, t4 (8 x 16): A = 0 wholly inside the window's circle, else $20
  sty ms_ys
  lda t4
  sec
  sbc #MS_CY
  bcs :+
  eor #$FF
  adc #1
: sta t7
  lda t4
  clc
  adc #15
  sec
  sbc #MS_CY
  bcs :+
  eor #$FF
  adc #1
: cmp t7
  bcs :+
  lda t7
: cmp #MS_R
  bcs @out
  tay
  lda ms_hw,y
  sta t7
  lda #MS_CX
  sec
  sbc t7
  beq :+
  cmp t3
  beq :+
  bcs @out
: lda t3
  clc
  adc #8
  sta t8
  lda #MS_CX
  clc
  adc t7
  cmp t8
  bcc @out
  ldy ms_ys
  lda #0
  rts
@out:
  ldy ms_ys
  lda #$20
  rts

.macro MSPIC p, xx, yy
  lda #<p
  sta ptr
  lda #>p
  sta ptr+1
  lda xx
  sta ms_x
  lda yy
  sta ms_y
  jsr ms_draw
.endmacro

ms_sprites:
  lda #0
  sta oam_i
  sta ms_flip
  sta ms_pri0
  inc ms_sh
  lda ms_sh
  cmp #100
  bcc :+
  lda #0
  sta ms_sh
: lda g_t
  and #1
  beq :+
  jsr ms_scene_d
: jsr ms_cursor_in
  jsr ms_seal_in
  jsr ms_kurobane
  jsr ms_twinkle
  lda g_t
  and #1
  bne :+
  jsr ms_scene_d
: jmp oam_clear_rest
ms_cursor_in:              ; (Tsukimi comes once the first plaque is half in: select.js enter(0) > 0.5)
  lda g_t+1
  bne :+
  lda g_t
  cmp #8
  bcs :+
  rts
: jmp ms_cursor
ms_seal_in:                ; (the seal and the sheen slide in with their plaque)
  ldx sel
  lda ms_ox,x
  cmp #255
  beq :+
  sta ms_xo
  jsr ms_seal
  lda #0
  sta ms_xo
: rts
ms_scene_d:                ; (the scene drawn first or last by turns: a crowded line flickers instead of losing one)
  jsr ms_scene
  lda #0
  sta ms_pri0
  sta ms_flip
  rts

; Tsukimi by the chosen plaque: hopping to it, blinking now and then; on GO jumping for joy
ms_cursor:
  ldx sel
  lda ms_ply,x
  clc
  adc #14
  sta t9
  lda ms_go
  beq @ch
  and #15
  tax
  lda t9
  sec
  sbc ms_gj,x
  sta t9
  lda ms_gj,x
  beq :+
  lda #<mss_py_jump
  ldy #>mss_py_jump
  bne @put
: lda #<mss_py_cheer
  ldy #>mss_py_cheer
  bne @put
@ch:
  ldx ms_since
  cpx #8
  bcs @idle
  lda t9
  sec
  sbc ms_hop,x
  sta t9
  lda #<mss_py_jump
  ldy #>mss_py_jump
  bne @put
@idle:
  lda g_t
  and #32
  bne @st
  lda g_t
  and #63
  cmp #4
  bcs @st
  lda #<mss_py_blink
  ldy #>mss_py_blink
  bne @put
@st:
  lda #<mss_py_stand
  ldy #>mss_py_stand
@put:
  sta ptr
  sty ptr+1
  lda #1
  sta ms_x
  lda t9
  sta ms_y
  jmp ms_draw

; the washi's seal (its stars, the tutorial's book), the sheen running across it; on GO the GO seal slams down
ms_seal_tab_lo: .byte <mss_seal1, <mss_seal2, <mss_seal3, <mss_seal0
ms_seal_tab_hi: .byte >mss_seal1, >mss_seal2, >mss_seal3, >mss_seal0
ms_seal:
  ldx sel
  lda ms_ply,x
  sta t9
  ; the sheen: the first 36 frames of every 100, 4 dots a frame
  lda ms_sh
  cmp #36
  bcs @nosh
  asl
  asl
  adc #MS_X0 + 4
  sta t8
  MSPIC mss_sheen, t8, t9
  lda t8
  sec
  sbc #8
  cmp #MS_X0 + 2
  bcc @nosh
  sta t8
  lda t9
  clc
  adc #16
  sta t7
  MSPIC mss_sheen, t8, t7
@nosh:
  lda ms_go
  bne @go
  lda t9
  clc
  adc #3
  sta t9
  ldx sel
  lda ms_seal_tab_lo,x
  sta ptr
  lda ms_seal_tab_hi,x
  sta ptr+1
  lda #MS_X0 + MS_CW - 22
  sta ms_x
  lda t9
  sta ms_y
  jmp ms_draw
@go:
  ; slamming: from 24 dots above in 6 frames
  lda t9
  clc
  adc #3
  sta t9
  lda ms_go
  cmp #7
  bcs :+
  eor #$FF
  sec
  adc #7                   ; 7 - go
  asl
  asl
  sta t8
  lda t9
  sec
  sbc t8
  sta t9
: lda #MS_X0 + MS_CW - 22
  sta t8
  MSPIC mss_go, t8, t9
  ; its sparks, frames 7..16
  lda ms_go
  sec
  sbc #7
  bcc @r
  cmp #10
  bcs @r
  sta t0                   ; frame * 12 → ray table
  asl
  adc t0
  asl
  asl
  sta t0
  lda #6
  sta t1
@ray:
  ldx t0
  lda ms_ray,x
  clc
  adc t8
  sta ms_x
  lda ms_ray+1,x
  clc
  adc t9
  sta ms_y
  lda #<mss_spark
  sta ptr
  lda #>mss_spark
  sta ptr+1
  jsr ms_draw
  inc t0
  inc t0
  dec t1
  bne @ray
@r:
  rts

; Kurobane: flying in to his perch on the window's top, perched, flying off on GO
MS_KBX = MS_CX - 12
MS_KBY = MS_CY - MS_R - 6 - 32      ; (his pictures are 32 tall, 8 empty rows on top)
ms_kurobane:
  lda #$40
  sta ms_flip
  lda ms_go
  beq @in
  asl
  sta t0
  clc
  adc #MS_KBX
  bcs @r                   ; (off to the right)
  sta t8
  lda #MS_KBY
  sec
  sbc t0
  bcc @r
  sta t9
  lda ms_go
  bne @fly
@in:
  lda g_t+1
  bne @perch
  lda g_t
  cmp #MS_KB_IN
  bcs @perch
  eor #$FF
  sec
  adc #MS_KB_IN            ; k = MS_KB_IN - t
  sta t0
  asl
  clc
  adc #MS_KBX
  bcs @r
  sta t8
  lda t0
  asl
  adc t0
  sta t0
  lda #MS_KBY
  sec
  sbc t0
  bcc @r
  sta t9
  lda g_t
  lsr
@fly:
  lsr
  lsr
  and #1
  tax
  lda ms_kbfly,x
  sta chr_bank+5
  lda #<msg_tg_fly0
  ldy #>msg_tg_fly0
  bne @put
@perch:
  lda #MS_KBX
  sta t8
  lda #MS_KBY
  sta t9
  lda g_t
  lsr
  lsr
  lsr
  lsr
  and #1
  tax
  lda ms_kbidle,x
  sta chr_bank+5
  lda #<msg_tg_idle0
  ldy #>msg_tg_idle0
@put:
  sta ptr
  sty ptr+1
  lda t8
  sta ms_x
  lda t9
  sta ms_y
  jsr ms_draw
@r:
  lda #0
  sta ms_flip
  rts
ms_kbfly:  .byte CHR_R5 + TGF_FLY0, CHR_R5 + TGF_FLY1
ms_kbidle: .byte CHR_R5 + TGF_IDLE0, CHR_R5 + TGF_IDLE1

; a few stars of the night twinkle
ms_twx: .byte 178, 246, 186, 240, 212   ; (clear of Kurobane's lines and the plaques')
ms_twy: .byte 142, 136, 186, 176, 200
ms_twinkle:
  ldx #4
@t:
  stx t9
  txa
  asl
  asl
  asl
  asl
  adc g_t                  ; (x * 16 + t) & 63 < 8: bright
  and #63
  cmp #8
  lda #<mss_tw0
  ldy #>mss_tw0
  bcs :+
  lda #<mss_tw1
  ldy #>mss_tw1
: sta ptr
  sty ptr+1
  lda ms_twx,x
  sta ms_x
  lda ms_twy,x
  sta ms_y
  jsr ms_draw
  ldx t9
  dex
  bpl @t
  rts

; ---------------- the scenes in the moon window (select.js scene(i, t)) ----------------
MS_X_START = MS_CX - MS_R - 16
ms_spd:  .byte 60, 156, 130, 0              ; the run's speed (1/256 dot a frame)
ms_xend: .word MS_X_START + MS_R * 2 + 32, MS_X_START + MS_R * 2 + 56, MS_X_START + MS_R * 2 + 56, 999
ms_scene_start:
  lda #0
  sta ms_px
  sta ms_px+2
  sta ms_c50
  sta ms_c60
  lda #MS_X_START
  sta ms_px+1
  rts
; at: the scene's x + off → ms_x; C set when it is off the screen
.macro MSAT off
  lda ms_px+1
  clc
  adc #<(off)
  sta ms_x
  lda ms_px+2
.if (off) < 0
  adc #$FF
.else
  adc #0
.endif
  cmp #1                   ; C set: not on screen
.endmacro
.macro MSACT p, yy
  lda #<p
  sta ptr
  lda #>p
  sta ptr+1
  lda yy
  sta ms_y
  jsr ms_draw
.endmacro
ms_scene:
  ; the run along the hill (and the cycles) go on whatever is drawn
  ldx ms_show
  lda ms_px
  clc
  adc ms_spd,x
  sta ms_px
  bcc :+
  inc ms_px+1
  bne :+
  inc ms_px+2
: txa
  asl
  tay
  lda ms_px+1
  cmp ms_xend,y
  lda ms_px+2
  sbc ms_xend+1,y
  bcc :+
  jsr ms_scene_start
: inc ms_c50
  lda ms_c50
  cmp #50
  bcc :+
  lda #0
  sta ms_c50
: inc ms_c60
  lda ms_c60
  cmp #60
  bcc :+
  lda #0
  sta ms_c60
: lda #$FF                 ; clipped by the circle; all behind while the shoji are not open
  ldx ms_shut
  beq :+
  lda #$20
: sta ms_pri0
  lda ms_show
  beq ms_sc_easy
  cmp #1
  bne :+
  jmp ms_sc_normal
: cmp #2
  bne :+
  jmp ms_sc_arcade
: jmp ms_sc_tut

; EASY: Tsukimi strolls, a sleepy wisp drifts after her, dango hang in the air
ms_dgx_e: .byte MS_CX - 22, MS_CX, MS_CX + 22
ms_sc_easy:
  ldx #2
@dg:
  stx t9
  lda ms_px+2
  bne @nd
  lda ms_px+1
  cmp ms_dgx_e,x
  bcs @nd
  lda ms_dgx_e,x
  sec
  sbc #4
  sta ms_x
  txa
  asl
  asl
  asl
  sta t0
  lda g_t
  lsr
  lsr
  clc
  adc t0
  and #31
  tay
  lda ms_bob,y
  lsr
  clc
  adc #MS_GY - 27
  sta ms_y
  lda #<mss_dango
  sta ptr
  lda #>mss_dango
  sta ptr+1
  jsr ms_draw
@nd:
  ldx t9
  dex
  bpl @dg
  MSAT 0
  bcs :+
  lda g_t
  and #16
  tax
  lda #<mss_py_run1
  ldy #>mss_py_run1
  cpx #0
  bne @r1
  lda #<mss_py_run2
  ldy #>mss_py_run2
@r1:
  sta ptr
  sty ptr+1
  lda #MS_GY - 16
  sta ms_y
  jsr ms_draw
: ; the wisp and its z
  lda g_t
  lsr
  lsr
  and #31
  tay
  lda ms_bob,y
  clc
  adc #MS_GY - 25
  sta t8
  MSAT -26
  bcs @r
  lda ms_x
  sta t7
  lda g_t
  and #32
  beq :+
  MSACT msg_wisp0, t8
  jmp @z
: MSACT msg_wisp1, t8
@z:
  lda g_t
  and #63
  cmp #40
  bcs @r
  lsr
  lsr
  lsr
  lsr
  sta t0
  lda t8
  sec
  sbc #6
  sbc t0
  sta ms_y
  lda t7
  clc
  adc #12
  bcs @r
  sta ms_x
  lda #<mss_zz
  sta ptr
  lda #>mss_zz
  sta ptr+1
  jmp ms_draw
@r:
  rts

; NORMAL: a dash across the hill with a tanuki on her heels, grabbing dango as she goes
ms_dgx_n: .byte MS_CX - 27, MS_CX - 10, MS_CX + 7, MS_CX + 24
ms_dgy_n: .byte MS_GY - 40, MS_GY - 46, MS_GY - 40, MS_GY - 46   ; (above Tsukimi's and the cursor's lines: 8 a line)
ms_sc_normal:
  ldx #3
@dg:
  stx t9
  lda ms_px+2
  bne @nd
  lda ms_px+1
  clc
  adc #8
  bcs @nd
  cmp ms_dgx_n,x
  bcs @sp                  ; x + 8 >= dx: taken (a spark just after)
  lda ms_dgx_n,x
  sec
  sbc #4
  sta ms_x
  lda ms_dgy_n,x
  sta ms_y
  lda #<mss_dango
  sta ptr
  lda #>mss_dango
  sta ptr+1
  jsr ms_draw
  jmp @nd
@sp:
  sec
  sbc ms_dgx_n,x
  cmp #10
  bcs @nd
  lda ms_dgx_n,x
  sec
  sbc #3
  sta ms_x
  lda ms_dgy_n,x
  clc
  adc #14
  sta ms_y
  lda #<mss_spark
  sta ptr
  lda #>mss_spark
  sta ptr+1
  jsr ms_draw
@nd:
  ldx t9
  dex
  bpl @dg
  ; Tsukimi: running, a jump every 50 frames
  MSAT 0
  bcs @tan
  lda #MS_GY - 16
  ldx ms_c50
  cpx #18
  bcs :+
  sec
  sbc ms_jn,x
  sta ms_y
  lda #<mss_py_jump
  ldy #>mss_py_jump
  bne @pp
: sta ms_y
  jsr ms_runframe
@pp:
  sta ptr
  sty ptr+1
  jsr ms_draw
@tan:
  MSAT -22
  bcs @r
  lda #MS_GY - 16
  sta t8
  lda g_t
  and #8
  beq :+
  MSACT msg_tanuki0, t8
  rts
: MSACT msg_tanuki1, t8
@r:
  rts
ms_runframe:               ; A / Y = Tsukimi's run frame for the frame count
  lda g_t
  lsr
  lsr
  and #3
  tax
  lda ms_run_lo,x
  ldy ms_run_hi,x
  rts
ms_run_lo: .byte <mss_py_run0, <mss_py_run1, <mss_py_run2, <mss_py_run3
ms_run_hi: .byte >mss_py_run0, >mss_py_run1, >mss_py_run2, >mss_py_run3

; ARCADE: the hopping umbrella ghost and the oni close in
ms_sc_arcade:
  MSAT 0
  bcs @ka
  lda #MS_GY - 16
  sta ms_y
  jsr ms_runframe
  sta ptr
  sty ptr+1
  jsr ms_draw
  lda g_t
  and #8
  beq @ka
  MSAT 5
  bcs @ka
  lda #MS_GY - 30
  sta ms_y
  lda #<mss_ex
  sta ptr
  lda #>mss_ex
  sta ptr+1
  jsr ms_draw
@ka:
  MSAT -20
  bcs @oni
  lda g_t
  ldx #0
: cmp #28
  bcc :+
  sbc #28
  bcs :-
: tax
  lda #MS_GY - 16
  sec
  sbc ms_kh,x
  sta t8
  lda g_t
  and #8
  beq :+
  MSACT msg_kasa0, t8
  jmp @oni
: MSACT msg_kasa1, t8
@oni:
  MSAT -46
  bcs @r
  lda g_t
  lsr
  lsr
  lsr
  lsr
  and #1
  clc
  adc #MS_GY - 32
  sta t8
  MSACT msg_oni0, t8
@r:
  rts

; TUTORIAL: Kurobane points at a lesson; Tsukimi practises a jump over a dango, the A button lights up as she does
ms_sc_tut:
  lda #$40
  sta ms_flip
  lda #MS_CX + 10
  sta ms_x
  lda #MS_GY - 24 - 8
  sta t8
  lda g_t
  and #16
  beq :+
  MSACT msg_tg_idle0, t8
  jmp @k
: MSACT msg_tg_idle1, t8
@k:
  lda #0
  sta ms_flip
  lda #MS_CX - 12
  sta t8
  lda #MS_GY - 9
  sta t7
  MSPIC mss_dango, t8, t7
  ; the A button (lit while she takes off)
  lda #MS_CX - 24
  sta t8
  lda #MS_GY - 40
  sta t7
  lda ms_c60
  cmp #8
  bcs :+
  MSPIC mss_abtn1, t8, t7
  jmp @py
: MSPIC mss_abtn, t8, t7
@py:
  ldx ms_c60
  cpx #24
  bcc :+
  ldx #24
: stx t0                   ; x = CX - 28 + min(ph, 24) * 7 / 8
  txa
  asl
  asl
  asl
  sec
  sbc t0
  lsr
  lsr
  lsr
  clc
  adc #MS_CX - 28
  sta ms_x
  lda #MS_GY - 16
  ldx ms_c60
  cpx #24
  bcs @stand
  sec
  sbc ms_jt,x
  ldy ms_jt,x
  beq @stand
  sta ms_y
  lda #<mss_py_jump
  ldy #>mss_py_jump
  bne @put
@stand:
  sta ms_y
  lda #<mss_py_stand
  ldy #>mss_py_stand
@put:
  sta ptr
  sty ptr+1
  jmp ms_draw
