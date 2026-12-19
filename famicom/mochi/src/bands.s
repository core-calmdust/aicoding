; PETTANTAN! (Famicom) — the play screen's bands.
; A dango is two rows tall and has to fill a 16x16 attribute block of its own (palette 0), or the floor under it
; would take the dango's colours. Floors are 5 rows apart, so they alternate between even and odd NT rows; the
; stage is therefore cut into bands (tools/bgart.py row_offsets), each one showing the nametable a row further
; down than the band above. The VRC6 scanline IRQ moves the PPU's v in the hblank above each band's first line.
; NT rows 30+ are in the second nametable ($2800): the play screen uses horizontal mirroring.
SPLIT_LEAD = 20           ; scanlines from the NMI's arming to line 0 (tools: the split timing check)
SPLIT_WAIT = 12           ; the IRQ handler's wait (x 5 cycles) before the last write (17 before the R0-R2 writes, 24 cycles)
MAXSP      = 9            ; (the bonus stage's swaying rows from round 2: 9 splits, bonus.s bn_list)

.segment "WRAM"
row_nt:   .res 30         ; per screen row its NT row (0-59)
bd_n:     .res 1
bd_lat:   .res MAXSP + 2  ; the counter's latch for each split (then zeros: no more IRQs before the next NMI)
bd_hi:    .res MAXSP      ; $2006 high byte (nametable), $2005 y, $2006 low byte
bd_y:     .res MAXSP
bd_lo:    .res MAXSP
bd_x:     .res MAXSP      ; (IRQ_LIST, the mode select) $2005 x, R2, R3 per split
bd_r2:    .res MAXSP
bd_r3:    .res MAXSP

.segment "ZEROPAGE"
bd_i:     .res 1          ; the next split (IRQ)

.segment "FIXED"
; sr_rowaddr: A = screen row → ptr = its PPU address (X changed); sr_rowaddr2 also ptr2 = its place in nt_copy
sr_rowaddr:
  tax
  lda row_nt,x
  jsr ntaddr
  lda ptr+1
  ora #$20
  sta ptr+1
  rts
sr_rowaddr2:
  tax
  lda row_nt,x
; ntaddr2: A = NT row (0-59) → ptr = its PPU address ($2000 / $2800 + row * 32), ptr2 = its place in nt_copy
ntaddr2:
  cmp #30
  bcc :+
  sbc #30
  sta ptr
  lda #$02                ; $2800 and nt_copy + 1024 ($08 after the two rol below)
  bne :++
: sta ptr
  lda #0
: sta ptr+1
  lda ptr
  asl
  asl
  asl
  asl
  rol ptr+1
  asl
  rol ptr+1
  sta ptr
  lda ptr+1               ; nt_copy + (NT2 ? 1024 : 0) + row * 32
  and #$08
  lsr
  sta ptr2+1
  lda ptr+1
  and #$03
  ora ptr2+1
  sta ptr2+1
  lda ptr
  clc
  adc #<nt_copy
  sta ptr2
  lda ptr2+1
  adc #>nt_copy
  sta ptr2+1
  lda ptr+1
  ora #$20
  sta ptr+1
  rts
; ntaddr: as ntaddr2 without ptr2 (ptr+1 without the $20)
ntaddr:
  cmp #30
  bcc :+
  sbc #30
  sta ptr
  lda #$02                ; $08 after the two rol
  bne :++
: sta ptr
  lda #0
: sta ptr+1
  lda ptr
  asl
  asl
  asl
  asl
  rol ptr+1
  asl
  rol ptr+1
  sta ptr
  rts

; bands_load: (stage_bg, bank 3 in, X = background) the row map, the second nametable and the split table
bands_load:
  lda bg_rows_lo,x
  sta ptr
  lda bg_rows_hi,x
  sta ptr+1
  ldy #29
: lda (ptr),y
  sta row_nt,y
  dey
  bpl :-
  ; the second nametable: rows 0-7, then 16 attribute bytes (horizontal mirroring from here on)
  lda #$A4
  sta VRC_CTRL
  lda bg_nt2_lo,x
  sta ptr
  lda bg_nt2_hi,x
  sta ptr+1
  lda #$28
  sta PPUADDR
  lda #0
  sta PPUADDR
  ldy #0
: lda (ptr),y
  sta nt_copy+1024,y
  sta PPUDATA
  iny
  bne :-
  ; rows 8-29 of it: blank
  lda #0
  ldy #(22 * 32) / 8
: sta PPUDATA
  sta PPUDATA
  sta PPUDATA
  sta PPUDATA
  sta PPUDATA
  sta PPUDATA
  sta PPUDATA
  sta PPUDATA
  dey
  bne :-
  lda #$2B
  sta PPUADDR
  lda #$C0
  sta PPUADDR
  inc ptr+1               ; the attribute bytes follow the 256 tile bytes
  ldy #0
: lda (ptr),y
  sta nt_copy+1024+960,y
  sta PPUDATA
  iny
  cpy #16
  bne :-
  lda #0
: sta PPUDATA
  iny
  cpy #64
  bne :-
  ; the splits: per band start k the IRQ at line 8k - 1 (from the NMI: SPLIT_LEAD + 8k - 1 lines)
  lda bg_sp_lo,x
  sta ptr
  lda bg_sp_hi,x
  sta ptr+1
  ldy #0
  lda (ptr),y
  clc
  adc #1                  ; and first the HUD's split at row 3 (no move: v as it runs), for the play field's R3
                          ; (a lesson: under its caption band, capr_tab; the IRQ puts the play field's R0-R2 back there)
  sta bd_n
  lda #0
  ldx #MAXSP + 1
: sta bd_lat,x
  dex
  bpl :-
  lda #(256 - SPLIT_LEAD) & 255   ; t0 = the previous IRQ's line (the NMI's arming: line -SPLIT_LEAD)
  sta t0
  ldx #0
@s:
  cpx bd_n
  beq @done
  stx t3
  ldx g_tut
  lda capr_tab,x
  ldx t3
  cpx #0
  beq :+
  iny
  lda (ptr),y             ; k
: sta t1
  asl
  asl
  asl
  sec
  sbc #1                  ; the IRQ's line: 8k - 1 (the hblank above the band)
  sta t2
  lda t0                  ; latch = 256 - (line - previous)
  sec
  sbc t2
  sta bd_lat,x
  lda t2
  sta t0
  ; the NT row at k
  sty t3
  ldy t1
  lda row_nt,y
  ldy t3
  cmp #30
  bcc :+
  sbc #30
  pha
  lda #$08
  bne :++
: pha
  lda #$00
: sta bd_hi,x
  pla
  asl
  asl
  asl
  sta bd_y,x
  asl
  asl
  and #$e0
  sta bd_lo,x
  inx
  bne @s
@done:
  rts
