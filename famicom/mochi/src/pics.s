; PETTANTAN! (Famicom) — the picture screens (tools/screens.py): load a picture, animate its CHR frames, reveal its
; typed text, switch its alternates, and the VRC6 scanline IRQ that gives the part below split_row its own CHR banks.
; Picture data is seen at $C000 (pieces 12-19); this code is in the SCREENS bank ($8000).
.segment "ZEROPAGE"
pic_ptr:   .res 2

.segment "WRAM"
pic_flags: .res 1          ; 1 split, 2 font, 4 alternates, 8 a digit cell, 16 sprites
pic_nfr:   .res 1
pic_ksh:   .res 1
pic_kmask: .res 1
pic_nph:   .res 1
pic_ph:    .res 6          ; phase thresholds (frames), words
pic_tb:    .res 32         ; per frame: R0-R3 above the split (or the whole screen)
pic_split: .res 1
pic_bb:    .res 32         ; per frame: R0-R3 below the split
pic_full:  .res 2          ; when the typing is done
pic_rv:    .res 2          ; next reveal entry
pic_rvn:   .res 1          ; entries left
pic_alt:   .res 2
pic_dig:   .res 2
pic_t:     .res 2
pic_pc:    .res 1          ; the data's 16 KB bank
pic_sv:    .res 1          ; the caller's bank
pic_a:     .res 1

PF_SPLIT = 1
PF_FONT  = 2
PF_ALTS  = 4
PF_DIGIT = 8
PF_SPR   = 16             ; still sprites over the picture (the title logo's drop and "!")

.segment "FIXED"
.include "gen/pics.inc"

; the picture data sit in their own 16 KB banks at $8000 (so $C000 can keep the DPCM samples): every entry point
; maps the picture's bank, and gives the caller's bank back on the way out
pic_load:
  lda pic_bank,x
  sta pic_pc
  txa
  jmp pic_wrap_load
pic_tick:
  ldy #0
  .byte $2C
pic_reveal:
  ldy #2
  .byte $2C
pic_alt_put:
  ldy #4
  .byte $2C
pic_digit:
  ldy #6
  .byte $2C
pic_wrap_load:
  ldy #8
  sta pic_a
  lda bank8
  sta pic_sv
  lda pic_pc
  jsr set_bank8
  lda pic_a
  jsr @go
  lda pic_sv
  jmp set_bank8
@go:
  lda pic_go+1,y
  pha
  lda pic_go,y
  pha
  lda pic_a
  rts                       ; into the routine (its address - 1 is on the stack)
pic_go: .word pi_tick-1, pi_reveal-1, pi_alt_put-1, pi_digit-1, pi_load-1

pic_rd:                    ; A = next byte of the picture data (flags from A)
  ldy #0
  lda (pic_ptr),y
  inc pic_ptr
  bne :+
  inc pic_ptr+1
: cmp #0
  rts

; pic_load: X = picture; rendering must be off. Leaves the palettes, banks and nametable set, the IRQ split armed.
pi_load:
  lda pic_lo,x
  sta pic_ptr
  lda pic_hi,x
  sta pic_ptr+1
  jsr pic_rd
  sta pic_flags
  jsr pic_rd
  sta pic_nfr
  jsr pic_rd
  sta pic_ksh
  jsr pic_rd
  sta pic_kmask
  jsr pic_rd
  sta pic_nph
  ldx pic_nph
  dex
  txa
  asl
  sta t0
  ldx #0
@ph:
  cpx t0
  beq @phd
  jsr pic_rd
  sta pic_ph,x
  inx
  bne @ph
@phd:
  ldx #0
: jsr pic_rd
  sta pal_buf,x
  inx
  cpx #32
  bne :-
  lda pal_buf
  sta pal_buf+16
  lda #1
  sta pal_dirty
  ; banks
  lda pic_nfr
  asl
  asl
  sta t0
  ldx #0
: jsr pic_rd
  sta pic_tb,x
  inx
  cpx t0
  bne :-
  lda #0
  sta irq_on
  lda pic_flags
  and #PF_SPLIT
  beq @nosplit
  jsr pic_rd
  sta pic_split
  ldx #0
: jsr pic_rd
  sta pic_bb,x
  inx
  cpx t0
  bne :-
  ; IRQ latch: about 21 lines from the NMI to the picture's top, then split_row * 8 lines
  lda pic_split
  asl
  asl
  asl
  clc
  adc #IRQ_LEAD
  eor #$ff
  clc
  adc #1
  sta irq_latch
  lda #1
  sta irq_on
@nosplit:
  jsr pic_rd
  sta pic_full
  jsr pic_rd
  sta pic_full+1
  ; still sprites: their bank (R4, 8x16 from $1000), then n OAM entries copied as they are (OAM was cleared by scr_off)
  lda pic_flags
  and #PF_SPR
  beq @nospr
  jsr pic_rd
  sta chr_bank+4
  jsr pic_rd
  asl
  asl
  sta t0
  ldx #0
: jsr pic_rd
  sta oam,x
  inx
  cpx t0
  bne :-
@nospr:
  ; the nametable + attributes (RLE)
  lda #$20
  sta PPUADDR
  lda #0
  sta PPUADDR
@rle:
  jsr pic_rd
  beq @rled
  bmi @run
  tax
: jsr pic_rd
  sta PPUDATA
  dex
  bne :-
  beq @rle
@run:
  and #$7f
  tax
  inx
  jsr pic_rd
: sta PPUDATA
  dex
  bne :-
  beq @rle
@rled:
  ; reveal entries: remember where they start, walk past them
  jsr pic_rd
  sta pic_rvn
  lda pic_ptr
  sta pic_rv
  lda pic_ptr+1
  sta pic_rv+1
  ldx pic_rvn
  beq @rvd
@rvw:
  lda #4
  jsr pic_skip
  jsr pic_rd              ; w
  sta m_a
  jsr pic_rd              ; h
  tay
  lda m_a
  jsr mul8
  lda m_p
  jsr pic_skip
  dex
  bne @rvw
@rvd:
  lda pic_ptr
  sta pic_alt
  lda pic_ptr+1
  sta pic_alt+1
  lda pic_flags
  and #PF_ALTS
  beq @noalt
  jsr pic_rd
  tax
@aw:
  lda #2
  jsr pic_skip
  jsr pic_rd
  sta m_a
  jsr pic_rd
  tay
  lda m_a
  jsr mul8
  lda m_p
  jsr pic_skip
  lda m_p
  jsr pic_skip
  dex
  bne @aw
@noalt:
  lda pic_ptr
  sta pic_dig
  lda pic_ptr+1
  sta pic_dig+1
  lda #0
  sta pic_t
  sta pic_t+1
  jsr pic_anim
  lda #0
  sta scroll_x
  sta scroll_y
  rts
pic_skip:                  ; skip A bytes
  clc
  adc pic_ptr
  sta pic_ptr
  bcc :+
  inc pic_ptr+1
: rts

; pic_tick: a frame of the picture — its CHR frame and the reveal entries that are due
pi_tick:
  inc pic_t
  bne :+
  inc pic_t+1
: jsr pic_anim
  jmp pi_reveal

; pic_anim: frame = phase * nk + (t >> kshift) & kmask; phase = thresholds passed
pic_anim:
  ldx #0                   ; phase + 1 being tried
  ldy #0
@p:
  inx
  cpx pic_nph
  bcs @pd
  lda pic_t
  cmp pic_ph,y
  lda pic_t+1
  sbc pic_ph+1,y
  bcc @pd
  iny
  iny
  jmp @p
@pd:
  dex
  ; x = phase
  lda #0
  cpx #0
  beq @m
  clc
: adc pic_kmask
  adc #1
  dex
  bne :-
@m:
  sta t0
  lda pic_t
  ldx pic_ksh
  beq @k
: lsr
  dex
  bne :-
@k:
  and pic_kmask
  clc
  adc t0
  asl
  asl
  tax
  ldy #0
: lda pic_tb,x
  sta chr_bank,y
  lda pic_bb,x
  sta irq_bank,y
  inx
  iny
  cpy #4
  bne :-
  rts

; pic_reveal: the entries whose time has come, as many as the VRAM queue takes this frame
pi_reveal:
  lda pic_rvn
  bne :+
  rts
: lda pic_rv
  sta pic_ptr
  lda pic_rv+1
  sta pic_ptr+1
  ldy #1
  lda (pic_ptr),y
  cmp pic_t+1
  bcc @due
  bne @r
  dey
  lda (pic_ptr),y
  cmp pic_t
  beq @due
  bcs @r
@due:
  ; room? (w + VB_ENTRY) * h: each row is an entry
  ldy #4
  lda (pic_ptr),y
  sta t2                  ; w
  iny
  lda (pic_ptr),y
  sta t3                  ; h
  lda t2
  bmi @col
  clc
  adc #VB_ENTRY
  ldy t3
  jsr mul8
  jsr vb_free
  cmp m_p
  bcc @r
  jsr @addr
@row:
  lda t2
  ldy #0
  jsr vb_open
  ldy #0
: lda (pic_ptr),y
  sta vbuf,x
  inx
  iny
  cpy t2
  bne :-
  lda t2
  jsr pic_skip
  lda ptr
  clc
  adc #32
  sta ptr
  bcc :+
  inc ptr+1
: dec t3
  bne @row
@next:
  lda pic_ptr
  sta pic_rv
  lda pic_ptr+1
  sta pic_rv+1
  dec pic_rvn
  jmp pi_reveal
@r:
  rts
@addr:                    ; ptr = the entry's PPU address; past its header
  ldy #2
  lda (pic_ptr),y
  sta ptr+1
  iny
  lda (pic_ptr),y
  sta ptr
  lda #6
  jmp pic_skip
@col:                     ; w = $81: one column of h tiles, written downwards (the stage intro's scroll)
  lda t3
  clc
  adc #VB_ENTRY
  sta m_p
  jsr vb_free
  cmp m_p
  bcc @r
  jsr @addr
  lda t3
  ldy #$80
  jsr vb_open
  ldy #0
: lda (pic_ptr),y
  sta vbuf,x
  inx
  iny
  cpy t3
  bne :-
  lda t3
  jsr pic_skip
  jmp @next

; pic_reveal_all: every entry now (t = the typing's end)
pic_to_full:
  lda pic_full
  sta pic_t
  lda pic_full+1
  sta pic_t+1
  rts

; pic_alt_put: A = alternate, X = 0 (first look) / 1 (second look)
pi_alt_put:
  sta t4
  stx t5
  lda pic_alt
  sta pic_ptr
  lda pic_alt+1
  sta pic_ptr+1
  jsr pic_rd              ; count
@w:
  jsr pic_rd
  sta ptr+1
  jsr pic_rd
  sta ptr
  jsr pic_rd
  sta t2
  jsr pic_rd
  sta t3
  ldy t3
  lda t2
  jsr mul8
  lda t4
  beq @this
  dec t4
  lda m_p
  asl
  jsr pic_skip
  jmp @w
@this:
  lda t5
  beq :+
  lda m_p
  jsr pic_skip
:
@row:
  lda t2
  ldy #0
  jsr vb_open
  ldy #0
: lda (pic_ptr),y
  sta vbuf,x
  inx
  iny
  cpy t2
  bne :-
  lda t2
  jsr pic_skip
  lda ptr
  clc
  adc #32
  sta ptr
  bcc :+
  inc ptr+1
: dec t3
  bne @row
  rts

; pic_digit: A = 0-9 at the digit cell, X = cells to the left (0, or the tens: 2 glyph / 1 font cells)
pi_digit:
  sta t4
  stx t5
  lda pic_dig
  sta pic_ptr
  lda pic_dig+1
  sta pic_ptr+1
  jsr pic_rd
  sta ptr+1
  jsr pic_rd
  sec
  sbc t5
  sta ptr
  bcs :+
  dec ptr+1
: jsr pic_rd
  sta t2                  ; width: 1 (font digit) / 2 (glyph)
  cmp #2
  beq @glyph
  lda #1
  ldy #0
  jsr vb_open
  lda t4
  clc
  adc #TID_D0
  sta vbuf,x
  rts
@glyph:
  lda t4
  asl
  asl
  jsr pic_skip
  lda #2
  ldy #0
  jsr vb_open
  jsr pic_rd
  sta vbuf,x
  jsr pic_rd
  sta vbuf+1,x
  lda ptr
  clc
  adc #32
  sta ptr
  lda #2
  ldy #0
  jsr vb_open
  jsr pic_rd
  sta vbuf,x
  jsr pic_rd
  sta vbuf+1,x
  rts

; ---------------- font text on the screens ----------------
; txt_at: write the TX string at (A = row, Y = col) from the pointer txt_p with length X
.segment "ZEROPAGE"
txt_p:     .res 2
.segment "SCREENS"
txt_at:
  stx t6
  sty t7
  jsr row_addr
  lda ptr
  clc
  adc t7
  sta ptr
  lda t6
  ldy #0
  jsr vb_open
  ldy #0
: lda (txt_p),y
  sta vbuf,x
  inx
  iny
  cpy t6
  bne :-
  rts
row_addr:                  ; A = row → ptr = $2000 + row * 32 (pictures: no scroll offset)
  sta ptr
  lda #0
  sta ptr+1
  asl ptr
  rol ptr+1
  asl ptr
  rol ptr+1
  asl ptr
  rol ptr+1
  asl ptr
  rol ptr+1
  asl ptr
  rol ptr+1
  lda ptr+1
  ora #$20
  sta ptr+1
  rts
; blank_row: A = row, the whole row to blank tiles
blank_row:
  jsr row_addr
  lda #32
  ldy #0
  jsr vb_open
  lda #0
  ldy #32
: sta vbuf,x
  inx
  dey
  bne :-
  rts
