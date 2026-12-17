; GHOST TRAIN (PC Engine): the flashlight's lit tiles (beam.c beam_tiles): the columns whose level changed, row by row,
; and their BAT entries (the cone's rows: cone12.s).
; ---- the diff of one row (beam.c): the columns [bd_ca, bd_cb) whose level changes from the old spans (o: rim
; [oa1, ob1), core [oa2, ob2)) to the new ones (n), and those equal to ncr / ncr2 (a column the background wrote again).
; Out: bd_n entries of bd_c (column) and bd_l (its new level 0 / 1 / 2). The dark attic's windows (dark.c): two more
; rim spans, old [wo0, wo1) [wo2, wo3) and new (bd_wn), each at least level 1.
.section .bss,"aw",@nobits
.global bd_ca, bd_cb, bd_o, bd_nn, bd_ncr, bd_ncr2, bd_n, bd_c, bd_l, bd_wo, bd_wn, bd_sg, bd_wx
bd_ca: .zero 1
bd_cb: .zero 1
bd_o: .zero 4          ; oa1 ob1 oa2 ob2
bd_nn: .zero 4         ; na1 nb1 na2 nb2
bd_ncr: .zero 1
bd_ncr2: .zero 1
bd_n: .zero 1
bd_wo: .zero 4
bd_wn: .zero 4
bd_sg: .zero 6         ; (beam.c beam_tiles: the column runs of a row to look at)
bd_wx: .zero 4         ; (… and the attic's windows near the screen)
bd_c: .zero 48
bd_l: .zero 48
bd_t: .zero 1
.section .rom_bank12,"ax",@progbits
.global beam_diff
beam_diff:
  ldy #0
  ldx bd_ca
.Ld_loop:
  cpx bd_cb
  bcc .Ld_go
  jmp .Ld_done
.Ld_go:
  lda #0
  cpx bd_o
  bcc .Ld_o
  cpx bd_o+1
  bcs .Ld_o
  lda #1
  cpx bd_o+2
  bcc .Ld_o
  cpx bd_o+3
  bcs .Ld_o
  lda #2
.Ld_o:
  cmp #0
  bne .Ld_o9
  cpx bd_wo
  bcc .Ld_o1
  cpx bd_wo+1
  bcc .Ld_o8
.Ld_o1:
  cpx bd_wo+2
  bcc .Ld_o9
  cpx bd_wo+3
  bcs .Ld_o9
.Ld_o8:
  lda #1
.Ld_o9:
  sta bd_t
  lda #0
  cpx bd_nn
  bcc .Ld_n
  cpx bd_nn+1
  bcs .Ld_n
  lda #1
  cpx bd_nn+2
  bcc .Ld_n
  cpx bd_nn+3
  bcs .Ld_n
  lda #2
.Ld_n:
  cmp #0
  bne .Ld_n9
  cpx bd_wn
  bcc .Ld_n1
  cpx bd_wn+1
  bcc .Ld_n8
.Ld_n1:
  cpx bd_wn+2
  bcc .Ld_n9
  cpx bd_wn+3
  bcs .Ld_n9
.Ld_n8:
  lda #1
.Ld_n9:
  cmp bd_t
  bne .Ld_put
  cpx bd_ncr
  beq .Ld_put
  cpx bd_ncr2
  bne .Ld_next
.Ld_put:
  sta bd_l,y
  txa
  sta bd_c,y
  iny
  cpy #48
  bcs .Ld_done
.Ld_next:
  inx
  jmp .Ld_loop
.Ld_done:
  sty bd_n
  rts

; ---- the diff's tiles of one row, onto the BAT (beam.c lit_entry): for each bd_c / bd_l, read the entry there, find
; the world's own (the palette mod P), and write its lit copy (level 1 / 2) or itself.
;   in: ba_adr (the row's BAT address), ba_wb ((n_base - CB) & 63), ba_k0 (slL - lim0: c + k0 = the slot, mod NCOL),
;       ba_p1 / ba_p2 (P, 2P). (Rows above bg_rtop are never lit here: the sky's light is the sprite cone, cone.c.)
NCOL = 44
.section .bss,"aw",@nobits
.global ba_adr, ba_wb, ba_k0, ba_p1, ba_p2
ba_adr: .zero 2
ba_wb: .zero 1
ba_k0: .zero 1
ba_p1: .zero 1
ba_p2: .zero 1
ba_i: .zero 1
ba_al: .zero 1
ba_ah: .zero 1
ba_el: .zero 1
ba_eh: .zero 1
ba_p: .zero 1
ba_vl: .zero 1
ba_vh: .zero 1
.section .rom_bank12,"ax",@progbits
.global beam_apply
beam_apply:
  lda #0
  sta ba_i
.La_loop:
  ldx ba_i
  cpx bd_n
  bcc 1f
  rts
1:
  ; the BAT address
  lda bd_c,x
  clc
  adc ba_wb
  and #63
  clc
  adc ba_adr
  sta ba_al
  lda ba_adr+1
  adc #0
  sta ba_ah
  ; read the entry
  lda #1
  sta vdc_ar
  sta $0000
  lda ba_al
  sta $0002
  lda ba_ah
  sta $0003
  lda #2
  sta vdc_ar
  sta $0000
  lda $0002
  sta ba_el
  lda $0003
  sta ba_eh
  ; its palette
  lsr a
  lsr a
  lsr a
  lsr a
  ; the station's own palettes (12, 13): never lit
  cmp #12
  bcc 7f
  inc ba_i
  jmp .La_loop
7:
  ; p mod P (p < 3P)
  cmp ba_p1
  bcc 4f
  sbc ba_p1
  cmp ba_p1
  bcc 4f
  sbc ba_p1
4:
  sta ba_p
  lda ba_eh
  and #$0F
  sta ba_eh
  ; ba_el / ba_eh: the world's tile (no palette), ba_p its palette
  lda bd_l,x
  bne .La_lit
  lda ba_p
  jmp .La_pal
.La_lit:
  cmp #2
  lda ba_p
  bcc 6f
  clc
  adc ba_p2
  jmp .La_pal
6:
  clc
  adc ba_p1
.La_pal:
  asl a
  asl a
  asl a
  asl a
  ora ba_eh
  sta ba_vh
  lda ba_el
  sta ba_vl
  ; write it (the diff only lists tiles whose level changed, or a column the background wrote again)
  lda #0
  sta vdc_ar
  sta $0000
  lda ba_al
  sta $0002
  lda ba_ah
  sta $0003
  lda #2
  sta vdc_ar
  sta $0000
  lda ba_vl
  sta $0002
  lda ba_vh
  sta $0003
  inc ba_i
  jmp .La_loop
