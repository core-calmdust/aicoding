; GHOST TRAIN (PC Engine): the flashlight's lit tiles (beam.c beam_tiles), row by row: the columns whose level changes
; from last frame's spans (o: rim [a1, b1), core [a2, b2), moved by the camera's step) to this frame's (n), and those
; the background has just written again (ncr / ncr2), onto the BAT: each tile's entry read, the world's own palette
; found (mod P) and its lit copy (level 1 / 2: + P / + 2P) or itself written.
; Only the columns near the spans' ends are looked at (where a level can change), not the whole span (2026-12-18:
; the light's cost was its rows' scan). The dark attic's round windows (dark.c): two more rim spans, old (bd_wo) and
; new (bd_wn), each at least level 1, rows WROW .. WROW + 5.
; (Rows above bg_rtop are never lit here: the sky's light is the sprite cone, cone.c.)
WROW = 5
.section .bss,"aw",@nobits
.global bt_th, bt_min, bt_r0, bt_r1, bt_sh, bt_lim0, bt_lim1, bd_ncr, bd_ncr2, bt_nw, bt_ow, bt_nwn, bd_wx, ba_wb, ba_p1, ba_p2
bt_th: .zero 1         ; (spent(): a row only below it, once bt_min rows are done; 255: all)
bt_min: .zero 1
bt_r0: .zero 1         ; the rows [r0, r1) still to do (r0 left at the next one)
bt_r1: .zero 1
bt_sh: .zero 1         ; last frame's columns + sh: this frame's base
bt_lim0: .zero 1       ; the columns in VRAM [lim0, lim1)
bt_lim1: .zero 1
bd_ncr: .zero 1        ; the columns the background wrote again (255: none)
bd_ncr2: .zero 1
bt_nw: .zero 1         ; the windows near the screen (0 .. 2), their centres + 4 (px from column 0)
bt_ow: .zero 1         ; the windows lit last frame, this frame
bt_nwn: .zero 1
bd_wx: .zero 4
ba_wb: .zero 1         ; (n_base - CB) & 63: column 0's BAT column
ba_p1: .zero 1         ; P, 2P
ba_p2: .zero 1
bd_o: .zero 4          ; oa1 ob1 oa2 ob2
bd_nn: .zero 4         ; na1 nb1 na2 nb2
bd_wo: .zero 4
bd_wn: .zero 4
bt_wa: .zero 2         ; this row's windows' columns [a, e)
bt_we: .zero 2
bt_sg: .zero 1         ; (bit 0 / 1: window 0 / 1 to look at)
bt_r: .zero 1
bt_io: .zero 1         ; (bit 0: the old spans in this row, bit 1: the new)
bt_wr: .zero 1         ; (this row's window index + 1, or 0)
ba_al: .zero 1
ba_ah: .zero 1
.section .rom_bank12.rodata,"a",@progbits
WW: .byte 9, 19, 23, 23, 21, 15   ; the windows' half widths, rows WROW .. WROW + 5
.section .rom_bank12,"ax",@progbits
.global bt_rows
bt_rows:
  lda bt_r0
  sta bt_r
.Lrow:
  ldx bt_r
  cpx bt_r1
  bcc 1f
.Lstop:
  lda bt_r
  sta bt_r0
  rts
1:
  stz bt_io
  cpx o_r0
  bcc 2f
  cpx o_r1
  bcs 2f
  lda o_a1,x
  cmp o_b1,x
  bcs 2f
  inc bt_io               ; (1)
2:
  cpx n_r0
  bcc 3f
  cpx n_r1
  bcs 3f
  lda n_a1,x
  cmp n_b1,x
  bcs 3f
  lda bt_io
  ora #2
  sta bt_io
3:
  stz bt_wr
  lda bt_nw
  beq 4f
  txa
  sec
  sbc #WROW
  cmp #6
  bcs 4f
  inc a
  sta bt_wr
4:
  lda bt_io
  ora bt_wr
  bne 5f
  jmp .Lnext
5:
  ; the spans of this row (0 where none)
  lda bt_io
  lsr a
  bcc 6f
  lda o_a1,x
  clc
  adc bt_sh
  sta bd_o
  lda o_b1,x
  clc
  adc bt_sh
  sta bd_o+1
  lda o_a2,x
  clc
  adc bt_sh
  sta bd_o+2
  lda o_b2,x
  clc
  adc bt_sh
  sta bd_o+3
  bra 7f
6:
  stz bd_o
  stz bd_o+1
  stz bd_o+2
  stz bd_o+3
7:
  lda bt_io
  and #2
  beq 8f
  lda n_a1,x
  sta bd_nn
  lda n_b1,x
  sta bd_nn+1
  lda n_a2,x
  sta bd_nn+2
  lda n_b2,x
  sta bd_nn+3
  bra 9f
8:
  stz bd_nn
  stz bd_nn+1
  stz bd_nn+2
  stz bd_nn+3
9:
  ; the BAT row
  txa
  lsr a
  lsr a
  sta ba_ah
  txa
  and #3
  lsr a
  ror a
  ror a
  sta ba_al
  ; the windows (their spans before any column is looked at: a column's levels count both)
  stz bd_wo
  stz bd_wo+1
  stz bd_wo+2
  stz bd_wo+3
  stz bd_wn
  stz bd_wn+1
  stz bd_wn+2
  stz bd_wn+3
  stz bt_sg
  lda bt_wr
  bne 1f
  jmp .Lspans
1:
  tax
  lda WW-1,x
  sta __rc2               ; w
  ldy #0                  ; (window k: y = 0 / 1)
.Lwin:
  cpy bt_nw
  bcc 1f
  jmp .Lspans
1:
  tya
  asl a
  tax                     ; (x: WX's byte)
  lda bd_wx,x             ; a = (WX - w) >> 3
  sec
  sbc __rc2
  sta __rc3
  lda bd_wx+1,x
  sbc #0
  lsr a
  ror __rc3
  lsr a
  ror __rc3
  lsr a
  ror __rc3
  lda __rc3
  sta bt_wa,y
  lda bd_wx,x             ; e = (WX + w) >> 3
  clc
  adc __rc2
  sta __rc3
  lda bd_wx+1,x
  adc #0
  lsr a
  ror __rc3
  lsr a
  ror __rc3
  lsr a
  ror __rc3
  lda __rc3
  sta bt_we,y
  tya
  asl a
  tax                     ; (x: the spans' index 2k)
  lda bt_ow
  beq 2f
  lda bt_wa,y
  sta bd_wo,x
  lda bt_we,y
  sta bd_wo+1,x
2:
  lda bt_nwn
  beq 3f
  lda bt_wa,y
  sta bd_wn,x
  lda bt_we,y
  sta bd_wn+1,x
3:
  ; to look at: the windows' light came or went, or the background wrote one of its columns again
  lda bt_ow
  cmp bt_nwn
  bne 5f
  lda bd_ncr
  cmp bt_wa,y
  bcc 4f
  cmp bt_we,y
  bcc 5f
4:
  lda bd_ncr2
  cmp bt_wa,y
  bcc 6f
  cmp bt_we,y
  bcs 6f
5:
  lda bt_sg
  ora BIT2,y
  sta bt_sg
6:
  iny
  jmp .Lwin
.Lspans:
  ; the columns to look at: where the rim's ends moved, the core's, a span that came or went, a column written again
  lda bt_io
  cmp #3
  bne .Lone
  lda bd_o
  ldx bd_nn
  jsr seg2
  lda bd_o+1
  ldx bd_nn+1
  jsr seg2
  lda #0                  ; (bit 1: the old core is there, bit 0: the new; a2 >= b2 is none)
  ldx bd_o+2
  cpx bd_o+3
  bcs 1f
  ora #2
1:
  ldx bd_nn+2
  cpx bd_nn+3
  bcs 2f
  ora #1
2:
  cmp #0
  beq .Lnone2             ; (neither)
  cmp #3
  bne 1f
  lda bd_o+2
  ldx bd_nn+2
  jsr seg2
  lda bd_o+3
  ldx bd_nn+3
  jsr seg2
  bra .Lncr
1:
  lsr a
  bcc 2f
  lda bd_nn+2             ; (only the new)
  ldx bd_nn+3
  jsr seg
  bra .Lncr
2:
  lda bd_o+2              ; (only the old)
  ldx bd_o+3
  jsr seg
.Lnone2:
  bra .Lncr
.Lone:
  lsr a
  bcc 1f
  lda bd_o                ; (only the old: its rim)
  ldx bd_o+1
  jsr seg
  bra .Lwsg
1:
  lsr a
  bcc .Lwsg
  lda bd_nn               ; (only the new: its rim)
  ldx bd_nn+1
  jsr seg
.Lncr:
  ; (in the new rim: the column the background wrote again)
  lda bd_ncr
  cmp bd_nn
  bcc 1f
  cmp bd_nn+1
  bcs 1f
  tax
  inx
  jsr seg
1:
  lda bd_ncr2
  cmp bd_nn
  bcc .Lwsg
  cmp bd_nn+1
  bcs .Lwsg
  tax
  inx
  jsr seg
.Lwsg:
  lsr bt_sg
  bcc 1f
  lda bt_wa
  ldx bt_we
  jsr seg
1:
  lsr bt_sg
  bcc .Lnext
  lda bt_wa+1
  ldx bt_we+1
  jsr seg
.Lnext:
  inc bt_r
  lda bt_min
  beq 2f
  dec bt_min
  jmp .Lrow
2:
  jsr spent
  cmp bt_th
  bcc 1f
  jmp .Lstop
1:
  jmp .Lrow

BIT2: .byte 1, 2

; [min(a, x), max(a, x))
seg2:
  stx __rc4
  cmp __rc4
  bcc seg
  beq 9f
  sta __rc4
  txa
  ldx __rc4
  jmp seg
9:
  rts

; the columns [a, x): each whose level changed (or written again by the background), its tile
seg:
  cmp bt_lim0
  bcs 1f
  lda bt_lim0
1:
  cpx bt_lim1
  bcc 2f
  ldx bt_lim1
2:
  stx __rc5               ; (the end)
  tax
.Lcol:
  cpx __rc5
  bcc 1f
  rts
1:
  ; the old level
  lda #0
  cpx bd_o
  bcc .Lo
  cpx bd_o+1
  bcs .Lo
  lda #1
  cpx bd_o+2
  bcc .Lo
  cpx bd_o+3
  bcs .Lo
  lda #2
.Lo:
  cmp #0
  bne .Lo9
  cpx bd_wo
  bcc .Lo1
  cpx bd_wo+1
  bcc .Lo8
.Lo1:
  cpx bd_wo+2
  bcc .Lo9
  cpx bd_wo+3
  bcs .Lo9
.Lo8:
  lda #1
.Lo9:
  sta __rc6
  ; the new level
  lda #0
  cpx bd_nn
  bcc .Ln
  cpx bd_nn+1
  bcs .Ln
  lda #1
  cpx bd_nn+2
  bcc .Ln
  cpx bd_nn+3
  bcs .Ln
  lda #2
.Ln:
  cmp #0
  bne .Ln9
  cpx bd_wn
  bcc .Ln1
  cpx bd_wn+1
  bcc .Ln8
.Ln1:
  cpx bd_wn+2
  bcc .Ln9
  cpx bd_wn+3
  bcs .Ln9
.Ln8:
  lda #1
.Ln9:
  cmp __rc6
  bne .Lput
  cpx bd_ncr
  beq .Lput
  cpx bd_ncr2
  beq .Lput
  inx
  jmp .Lcol
.Lput:
  sta __rc6               ; (the level)
  stx __rc7
  ; the BAT address: row + ((c + wb) & 63)
  txa
  clc
  adc ba_wb
  and #63
  ora ba_al               ; (ba_al: (r & 3) << 6)
  sta __rc8
  ; read the entry
  lda #1
  sta vdc_ar
  sta $0000
  lda __rc8
  sta $0002
  lda ba_ah
  sta $0003
  lda #2
  sta vdc_ar
  sta $0000
  lda $0002
  sta __rc9
  lda $0003
  sta __rc10
  ; its palette (the station's own, 12 and 13: never lit), mod P
  lsr a
  lsr a
  lsr a
  lsr a
  cmp #12
  bcs .Lskip
  cmp ba_p1
  bcc 4f
  sbc ba_p1
  cmp ba_p1
  bcc 4f
  sbc ba_p1
4:
  ldy __rc6
  beq 6f
  clc
  adc ba_p1
  dey
  beq 6f
  clc
  adc ba_p1
6:
  asl a
  asl a
  asl a
  asl a
  sta __rc11
  lda __rc10
  and #$0F
  ora __rc11
  sta __rc10
  ; write it
  lda #0
  sta vdc_ar
  sta $0000
  lda __rc8
  sta $0002
  lda ba_ah
  sta $0003
  lda #2
  sta vdc_ar
  sta $0000
  lda __rc9
  sta $0002
  lda __rc10
  sta $0003
.Lskip:
  ldx __rc7
  inx
  jmp .Lcol
