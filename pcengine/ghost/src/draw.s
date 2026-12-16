; GHOST TRAIN (PC Engine): the track's inner loops for one 8-px world column (proto.c draw_column sets them up).
; They set pixels in the column's overlay: om[i] (covered) and o0-o2[i] (the colour's bitplanes 0-2; plane 3 is set in every track colour, 10-15: it is om), i = the world row
; minus the overlay's first row, and mark the 8-row groups they touch in rowhit[i >> 3].
;   post_fill: rows pf_i0 .. pf_i1-1 of a trestle post (pf_bb its pixels, pf_b15 those of entry 15, the rest 14)
;   ledger_col: the ledgers (and, at odd i, the X braces) of a trestle panel, for its i = li .. li+ln-1 in this column
;   rail_col: the rail's three rows and the ties for rc_n columns from ys pointer rc_ys
o2 = o0 + 256
.section .zp.bss,"aw",@nobits
.global pf_i0, pf_i1, pf_bb, pf_b15
.global lv, lva, lvb, ldy, ldya, ldyb, lbit, ln, lodd, lkmax, lbase, llimL, llimB
ly: .zero 2
pend_ly: .zero 2
lyA: .zero 2
lyB: .zero 2
.global rc_ys, rc_n, rc_bit, rc_lim, rc_base
rc_ys: .zero 2
.section .bss.draw,"aw",@nobits
pf_i0: .zero 1
pf_i1: .zero 1
pf_bb: .zero 1
pf_b15: .zero 1
pf_t: .zero 1
lv: .zero 3
lva: .zero 3
lvb: .zero 3
ldy: .zero 3            ; dY (24-bit, signed)
ldya: .zero 3           ; dY + 6144
ldyb: .zero 3           ; dY - 6144
lbit: .zero 1           ; the bit (pixel) index of the first i in the column
ln: .zero 1             ; how many i
lodd: .zero 1           ; 1 when the first i is odd
lkmax: .zero 1
lbase: .zero 2          ; the overlay row of y = 0 (-yb), signed
llimL: .zero 1          ; ledger rows: index < llimL
llimB: .zero 1          ; brace rows: index < llimB
lk: .zero 1
pend_n: .zero 1
pend_b: .zero 1
lb: .zero 1
sq_p: .zero 1
sq_lim: .zero 1
sq_y: .zero 2
rc_n: .zero 1
rc_bit: .zero 1
rc_lim: .zero 1
rc_base: .zero 1        ; yb + 2 (y - rc_base = the top row's index), < 256
rc_idx: .zero 1

.text
BITS: .byte 0x80, 0x40, 0x20, 0x10, 0x08, 0x04, 0x02, 0x01

; ---- the posts ----
.global post_fill
post_fill:
  lda pf_bb
  eor pf_b15
  eor #$FF
  sta pf_t              ; ~(pixels of entry 14)
  ldx pf_i0
  cpx pf_i1
  bcs 9f
1:
  lda om,x
  ora pf_bb
  sta om,x
  lda o0,x
  and pf_t
  ora pf_b15
  sta o0,x
  lda o1,x
  ora pf_bb
  sta o1,x
  lda o2,x
  ora pf_bb
  sta o2,x
  inx
  cpx pf_i1
  bne 1b
  ; the 8-row groups
  lda pf_i0
  lsr
  lsr
  lsr
  tax
  lda pf_i1
  dec a
  lsr
  lsr
  lsr
  sta pf_t
  lda #1
2:
  sta rowhit,x
  cpx pf_t
  inx
  bcc 2b
9:
  rts

; a post under what is drawn already: rows pf_i0 .. pf_i1-1 (pixels pf_bb, of them entry 15: pf_b15, the rest 14)
.global post_merge
post_merge:
  ldx pf_i0
1:
  lda om,x
  eor #$FF
  and pf_bb
  beq 2f
  sta pf_t              ; the post's pixels not covered yet
  ora om,x
  sta om,x
  lda pf_t
  and pf_b15
  ora o0,x
  sta o0,x
  lda pf_t
  ora o1,x
  sta o1,x
  lda pf_t
  ora o2,x
  sta o2,x
2:
  inx
  cpx pf_i1
  bne 1b
  rts

; set entry 15 at overlay row X (bit in A, kept; X lost)
plot15:
  sta pf_t
  ora om,x
  sta om,x
  lda pf_t
  ora o0,x
  sta o0,x
  lda pf_t
  ora o1,x
  sta o1,x
  lda pf_t
  ora o2,x
  sta o2,x
  txa
  lsr
  lsr
  lsr
  tax
  lda #1
  sta rowhit,x
  lda pf_t
  rts

; ---- the ledgers and braces ----
; ly = (v >> 13) + 12 - yb (+28 each k); check 0 <= ly < llimL
.global ledger_col
ledger_col:
  lda ln
  bne 0f
  rts
0:
  ; ---- one i ----
1:
  ; ly = ((v >> 13) + 12 + lbase), lyA = ((va >> 13) + 14 + lbase), lyB = ((vb >> 13) + 38 + lbase)
  lda lv+1
  sta ly
  lda lv+2
  sta ly+1
  jsr shr5_ly
  clc
  lda ly
  adc #12
  sta ly
  lda ly+1
  adc #0
  sta ly+1
  lda lodd
  beq 2f
  ; the braces' rows
  lda lva+1
  sta lyA
  lda lva+2
  sta lyA+1
  lda lvb+1
  sta lyB
  lda lvb+2
  sta lyB+1
  ldx #5
3: lda lyA+1
  cmp #$80
  ror lyA+1
  ror lyA
  lda lyB+1
  cmp #$80
  ror lyB+1
  ror lyB
  dex
  bne 3b
  clc
  lda lyA
  adc #14
  sta lyA
  lda lyA+1
  adc #0
  sta lyA+1
  clc
  lda lyB
  adc #38
  sta lyB
  lda lyB+1
  adc #0
  sta lyB+1
2:
  jsr lr_plot
7:
  ; next i: v += dY, va += dY + 6144, vb += dY - 6144
  clc
  lda lv
  adc ldy
  sta lv
  lda lv+1
  adc ldy+1
  sta lv+1
  lda lv+2
  adc ldy+2
  sta lv+2
  clc
  lda lva
  adc ldya
  sta lva
  lda lva+1
  adc ldya+1
  sta lva+1
  lda lva+2
  adc ldya+2
  sta lva+2
  clc
  lda lvb
  adc ldyb
  sta lvb
  lda lvb+1
  adc ldyb+1
  sta lvb+1
  lda lvb+2
  adc ldyb+2
  sta lvb+2
  lda lodd
  eor #1
  sta lodd
  inc lbit
  dec ln
  beq 8f
  jmp 1b
8:
  jmp pend_flush

; the rows of one i: ly (and lyA, lyB when lodd) are world rows; + lbase, then plot their k rows in the window
lr_plot:
  clc
  lda ly
  adc lbase
  sta ly
  lda ly+1
  adc lbase+1
  sta ly+1
  lda lodd
  beq 1f
  clc
  lda lyA
  adc lbase
  sta lyA
  lda lyA+1
  adc lbase+1
  sta lyA+1
  clc
  lda lyB
  adc lbase
  sta lyB
  lda lyB+1
  adc lbase+1
  sta lyB+1
1:
  ldx lbit
  lda BITS,x
  sta lb
  ; the ledger: pixels in a row with the same first row go as one (pend_*), the run flushed when the row changes
  lda pend_n
  beq 2f
  lda ly
  cmp pend_ly
  bne 3f
  lda ly+1
  cmp pend_ly+1
  bne 3f
  lda lb
  ora pend_b
  sta pend_b
  bra 4f
3:
  jsr pend_flush
2:
  lda ly
  sta pend_ly
  lda ly+1
  sta pend_ly+1
  lda lb
  sta pend_b
  lda #1
  sta pend_n
4:
  lda lodd
  beq 7f
  lda #<lyA
  ldx llimB
  jsr seq
  lda #<lyB
  ldx llimB
  jsr seq
7:
  rts

; plot the pending ledger run (if any)
pend_flush:
  lda pend_n
  beq 9f
  stz pend_n
  lda lb
  pha
  lda pend_b
  sta lb
  lda #<pend_ly
  ldx llimL
  jsr seq
  pla
  sta lb
9:
  rts

; plot the rows y, y+28, ... (lkmax of them) of the 16-bit row at zp address A that fall in 0 .. X-1 (entry 15, bit lb)
seq:
  sta sq_p
  stx sq_lim
  ldy lkmax
  ldx sq_p
  lda $2000,x           ; (the zero page is at $2000)
  sta sq_y
  lda $2001,x
  sta sq_y+1
  ; skip the rows above the window
1:
  lda sq_y+1
  bpl 2f
  clc
  lda sq_y
  adc #28
  sta sq_y
  bcc 11f
  inc sq_y+1
11:
  dey
  bne 1b
  rts
2:
  bne 9f                ; >= 256: below
3:
  ldx sq_y
  cpx sq_lim
  bcs 9f
  lda lb
  jsr plot15
  dey
  beq 9f
  clc
  lda sq_y
  adc #28
  sta sq_y
  bcc 3b
9:
  rts

; ly (16-bit, the top 16 bits of a 24-bit v) >>= 5, arithmetic
shr5_ly:
  ldx #5
1: lda ly+1
  cmp #$80
  ror ly+1
  ror ly
  dex
  bne 1b
  rts

; ---- the rail ----
; for each of rc_n columns: y = (rc_ys),y; rows y-2 (entry 12), y-1 (13), y (11); ties (entry 10) y+1, y+2 at bits 0, 1
.global rail_col
rail_col:
  ldy #0
1:
  lda (rc_ys),y
  sec
  sbc rc_base           ; the index of row y - 2
  bcc 8f                ; above the overlay (the rail's rows can only be partly in: checked one by one below)
  sta rc_idx
  phy
  ldx rc_bit
  lda BITS,x
  ldx rc_idx
  ; row y-2: entry 12 (planes 2, 3)
  cpx rc_lim
  bcs 7f
  jsr set12
  inx
  cpx rc_lim
  bcs 7f
  jsr set13
  inx
  cpx rc_lim
  bcs 7f
  jsr set11
  ldx rc_bit
  cpx #2
  bcs 7f
  ldx rc_idx
  inx
  inx
  inx
  cpx rc_lim
  bcs 7f
  jsr set10
  inx
  cpx rc_lim
  bcs 7f
  jsr set10
7:
  ply
  bra 9f
8:
  ; partly above: the rows one at a time (index -2 .. 2)
  phy
  sta rc_idx
  ldx rc_bit
  lda BITS,x
  ldx rc_idx
  inx
  beq 81f
  inx
  beq 80f
  jmp 7b                ; all above: nothing
80:
  ; rc_idx = -2: row y (index 0) is the first in
  ldx #0
  jsr set11
  bra 82f
81:
  ; rc_idx = -1: rows y-1 (index 0) and y (1)
  ldx #0
  jsr set13
  inx
  jsr set11
82:
  ldx rc_bit
  cpx #2
  bcs 83f
  ldx rc_idx
  inx
  inx
  inx
  jsr set10
  inx
  jsr set10
83:
  jmp 7b
9:
  iny
  inc rc_bit
  cpy rc_n
  beq 91f
  jmp 1b
91:
  rts

; set entry N at row X with the bit in A (A, X kept)
set12:                  ; 1100
  sta pf_t
  ora om,x
  sta om,x
  lda pf_t
  eor #$FF
  pha
  and o0,x
  sta o0,x
  pla
  and o1,x
  sta o1,x
  lda pf_t
  ora o2,x
  sta o2,x
  jmp hit
set13:                  ; 1101
  sta pf_t
  ora om,x
  sta om,x
  lda pf_t
  ora o0,x
  sta o0,x
  lda pf_t
  eor #$FF
  and o1,x
  sta o1,x
  lda pf_t
  ora o2,x
  sta o2,x
  jmp hit
set11:                  ; 1011
  sta pf_t
  ora om,x
  sta om,x
  lda pf_t
  ora o0,x
  sta o0,x
  lda pf_t
  ora o1,x
  sta o1,x
  lda pf_t
  eor #$FF
  and o2,x
  sta o2,x
  jmp hit
set10:                  ; 1010
  sta pf_t
  ora om,x
  sta om,x
  lda pf_t
  eor #$FF
  and o0,x
  sta o0,x
  lda pf_t
  ora o1,x
  sta o1,x
  lda pf_t
  eor #$FF
  and o2,x
  sta o2,x
hit:
  phx
  txa
  lsr
  lsr
  lsr
  tax
  lda #1
  sta rowhit,x
  plx
  lda pf_t
  rts
