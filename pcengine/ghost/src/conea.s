; GHOST TRAIN (PC Engine): the flashlight's light on the bare sky and through the background's gaps (cone.c): the
; background's tiles take the light by their palettes (beam.c), but colour 0 (the backdrop, the gaps in a tile) has no
; palette to change. There the light is sprites behind the background, on the background's own 8-dot grid: a 16×16
; cell for each 2×2 tiles the light reaches, each quarter the tiles' level (beam.c's spans: n_a1/n_b1 the rim's,
; n_a2/n_b2 the core's), in palette 14's colours 14 (the rim) and 15 (the core), band by band (beam2a.s lc_tab,
; irq.s). A cell is the sprite cache's by its four quarters (key $C000 | TL | TR << 2 | BL << 4 | BR << 6), made the
; first time (a few hundred cycles) and kept while it is used. Its entries are the last of the sprite table (behind
; every other sprite): the game's, a boss's, the moon's (moon.c puts them where cone_mlo says), then the light's.
.section .bss,"aw",@nobits
.global cn_dl, cn_dh, cn_xl, cn_xm, cn_xh, cn_up, cn_fl, cn_fm, cn_fh, cn_on, cone_mlo, cz_lo
CNP = 12
cn_dl: .zero CNP     ; the cone's planes (cone12.s): D: x a row (8.8 px, s16)
cn_dh: .zero CNP
cn_xl: .zero CNP     ; X: x at the lamp's row (16.8 px, s24; the pixel's and the row's half steps folded in)
cn_xm: .zero CNP
cn_xh: .zero CNP
cn_up: .zero CNP     ; 1: x < v, 0: x ≥ v
cn_fl: .zero CNP     ; 15·D (s24)
cn_fm: .zero CNP
cn_fh: .zero CNP
cn_on: .zero 1       ; the light shows this frame (beam.c beam_cone)
cone_mlo: .zero 1    ; the moon's first entry this frame (moon.c)
cz_lo: .zero 2       ; each table's first entry of the moon's last frame (cone_sata)
; (in the play the tail of base_pal (beam2.c) is free: THE END's is its own)
cz_play = base_pal + 96   ; cone_sat (cone.c): in the play; the first entry after the game's (and a boss's); a boss's
cz_top = base_pal + 97    ;   first (64: none); the table (0, 1)
cz_b0 = base_pal + 98
cz_t = base_pal + 104
gz_xb = base_pal + 105    ; (cone_sata's) x on the screen + 32 of column 0 (s16)
gz_y = base_pal + 107     ; the row pair's y + 64 (s16)
gz_r = base_pal + 109     ; the room in the table, then R
gz_n = base_pal + 110     ; the entries put
gz_a = base_pal + 111
gz_k = base_pal + 112
gz_row = base_pal + 113   ; the row pair's first row
gz_c = base_pal + 114     ; the column
gz_c1 = base_pal + 115    ; its end
gz_q = base_pal + 116     ; the cell's quarters
gz_x = base_pal + 117     ; (s16)
gz_v = base_pal + 119     ; its VRAM cell (u16)
cz_cnt = base_pal + 122   ; the list's entries
cz_rb = base_pal + 123    ; its first pair's row
gz_m = base_pal + 124     ; the memo's
NM = 10
NE = 28
ra1 = scratch + 140       ; (build's: the row pair's spans; scratch's tail, beam.c cone_rows's before)
rb1 = scratch + 141
ra2 = scratch + 142
rb2 = scratch + 143
gz_lq = base_pal + 99     ; (build's: the memo's last look)
gz_lx = base_pal + 100
mq = base_pal + 0         ; (the list and the memo: base_pal's head, free in the play)
mpl = base_pal + NM
mph = base_pal + 2 * NM
ms = base_pal + 3 * NM    ; (its slot)
ec = base_pal + 4 * NM
ei = base_pal + 4 * NM + NE
cz_nb = base_pal + 101    ; the list's n_base
NR = 40
CB = 8
CPAL = 14
CN_GO = 127                ; (spent(): the list made anew only below it)
.section .rom_bank18,"ax",@progbits
; MAWR = (Y, A), VWR selected
mawr:
  ldx #0
  stx vdc_ar
  stx $0000
  sty $0002
  sta $0003
  lda #2
  sta vdc_ar
  sta $0000
  rts
; empty entries from gz_a to A
clr:
  sta gz_k
  lda gz_a
  cmp gz_k
  bcs 2f
  stz gz_x+1
  asl a
  rol gz_x+1
  asl a
  rol gz_x+1
  clc
  adc sat_base
  tay
  lda gz_x+1
  adc sat_base+1
  jsr mawr
  lda gz_a
1:
  st1 #0
  st2 #0
  st1 #0
  st2 #0
  st1 #0
  st2 #0
  st1 #0
  st2 #0
  inc a
  cmp gz_k
  bcc 1b
2:
  rts
; the two rows' spans (gz_row, gz_row + 1; a row out of the spans: empty): ra1, rb1, ra2, rb2 the top's, sa1 … the bottom's
rowv:
  ldx #0
  ldy gz_row
1:
  cpy n_r0
  bcc 2f
  cpy n_r1
  bcs 2f
  lda n_a1,y
  sta ra1,x
  lda n_b1,y
  sta rb1,x
  lda n_a2,y
  sta ra2,x
  lda n_b2,y
  sta rb2,x
  bra 3f
2:
  stz ra1,x
  stz rb1,x
  stz ra2,x
  stz rb2,x
3:
  iny
  inx
  inx
  inx
  inx
  cpx #8
  bcc 1b
  rts
; the level of column X in the row at O (0, 1 the rim, 2 the core): Y
.macro LV o
  ldy #0
  cpx ra1+\o
  bcc 9f
  cpx rb1+\o
  bcs 9f
  iny
  cpx ra2+\o
  bcc 9f
  cpx rb2+\o
  bcs 9f
  iny
9:
.endm
; the quarters of the cell at column gz_c: A = gz_q (TL | TR << 2 | BL << 4 | BR << 6)
quarters:
  ldx gz_c
  inx
  LV 4
  tya
  asl a
  asl a
  sta gz_q
  dex
  LV 4
  tya
  ora gz_q
  asl a
  asl a
  sta gz_q
  inx
  LV 0
  tya
  ora gz_q
  asl a
  asl a
  sta gz_q
  dex
  LV 0
  tya
  ora gz_q
  sta gz_q
  rts
; the cell of quarters gz_q into VRAM cell gz_v: plane 0 the core's, planes 1-3 the light's (the rim's or the core's);
; a row's word: its high byte the left 8 dots
make:
  lda gz_v+1
  sta gz_k
  lda gz_v
  lsr gz_k
  ror a
  lsr gz_k
  ror a
  tax                     ; (cell · 64: its high byte cell >> 2, its low (cell & 3) << 6)
  lda gz_v
  and #3
  lsr a
  ror a
  ror a
  tay
  txa
  jsr mawr
  ldx #0
1:
  lda gz_q
  jsr qon
  sta __rc2               ; TL
  lda gz_q
  lsr a
  lsr a
  jsr qon
  sta __rc3               ; TR
  lda gz_q
  lsr a
  lsr a
  lsr a
  lsr a
  jsr qon
  sta __rc4               ; BL
  lda gz_q
  asl a
  rol a
  rol a
  jsr qon
  sta __rc5               ; BR
  ldy #8
2:
  lda __rc3
  sta $0002
  lda __rc2
  sta $0003
  dey
  bne 2b
  ldy #8
3:
  lda __rc5
  sta $0002
  lda __rc4
  sta $0003
  dey
  bne 3b
  inx
  cpx #4
  bcc 1b
  rts
; a quarter (A bits 0-1) for plane X: $FF when it is lit there (plane 0: the core only), else 0
qon:
  and #3
  cpx #0
  bne 1f
  cmp #2
  bne 2f
  lda #$FF
  rts
1:
  cmp #0
  beq 2f
  lda #$FF
  rts
2:
  lda #0
  rts

.global cone_sata
cone_sata:
  ; room = 64 − moon_n − top
  sec
  lda #64
  sbc moon_n
  sec
  sbc cz_top
  bcs 1f
  lda #0
1:
  sta gz_r
  stz gz_n
  lda cz_play
  and cn_on
  bne 2f
  jmp .Ls_end
2:
  ; the list made anew on the frames with new spans (beam.c beam_cone) when the frame has time for it (else the last
  ; one again); its cells' slots kept by the cache (used every frame: spr.c take), a slot taken back meanwhile not shown
  lda cn_on
  and #2
  beq 4f
  jsr spent
  cmp #CN_GO
  bcs 4f
  jsr build
4:
  lda cn_on
  and #1
  sta cn_on
  ldx #0
5:
  cpx gz_m
  bcs 8f
  lda mph,x
  cmp #$FF
  beq 7f
  lda ms,x
  asl a
  tay
  lda slot_key,y
  cmp mq,x
  bne 6f
  lda slot_key+1,y
  cmp #$C0
  bne 6f
  ldy ms,x
  lda frame8
  sta slot_age,y
  bra 7f
6:
  lda #$FF
  sta mph,x
7:
  inx
  bra 5b
8:
  ; column 0's x + 32: (n_base − CB) · 8 − camx + 32 (the list's n_base)
  sec
  lda cz_nb
  sbc #CB
  sta gz_xb
  lda cz_nb+1
  sbc #0
  sta gz_xb+1
  asl gz_xb
  rol gz_xb+1
  asl gz_xb
  rol gz_xb+1
  asl gz_xb
  rol gz_xb+1
  sec
  lda gz_xb
  sbc camx
  sta gz_xb
  lda gz_xb+1
  sbc camx+1
  sta gz_xb+1
  clc
  lda gz_xb
  adc #32
  sta gz_xb
  bcc 3f
  inc gz_xb+1
3:
  ; the entries: the list's first min(count, room), from 64 − that on
  lda cz_cnt
  cmp gz_r
  bcc 1f
  lda gz_r
1:
  sta gz_n
  bne 2f
  jmp .Ls_end
2:
  sec
  lda #64
  sbc gz_n
  stz gz_a
  asl a
  rol gz_a
  asl a
  rol gz_a
  clc
  adc sat_base
  tay
  lda gz_a
  adc sat_base+1
  jsr mawr
  lda #$FF
  sta gz_row              ; (the pair: none yet)
  stz gz_k                ; (the entry)
.Ls_ent:
  ldx gz_k
  lda ei,x
  lsr a
  lsr a
  lsr a
  lsr a
  cmp gz_row
  beq .Ls_same
  sta gz_row
  ; y + 64 = (rb + 2·pair) · 8 − camy + PY + 64: on the world's lines (64 + PY − 16 < y < 64 + PY + PH), else 0
  asl a
  clc
  adc cz_rb
  stz gz_y+1
  asl a
  rol gz_y+1
  asl a
  rol gz_y+1
  asl a
  rol gz_y+1
  sec
  sbc camy
  sta gz_y
  lda gz_y+1
  sbc camy+1
  sta gz_y+1
  clc
  lda gz_y
  adc #16 + 64
  sta gz_y
  bcc 2f
  inc gz_y+1
2:
  lda gz_y+1
  bmi 5f
  bne 3f
  lda gz_y
  cmp #65
  bcc 5f
  bra .Ls_same
3:
  cmp #1
  bne 5f
  lda gz_y
  cmp #36
  bcc .Ls_same
5:
  stz gz_y
  stz gz_y+1
.Ls_same:
  lda gz_y
  sta $0002
  lda gz_y+1
  sta $0003
  ; x + 32 = xb + c · 8
  lda ec,x
  stz gz_x+1
  asl a
  rol gz_x+1
  asl a
  rol gz_x+1
  asl a
  rol gz_x+1
  clc
  adc gz_xb
  sta $0002
  lda gz_x+1
  adc gz_xb+1
  and #3
  sta $0003
  lda ei,x
  and #15
  tay
  lda mpl,y
  sta $0002
  lda mph,y
  sta $0003
  st1 #CPAL
  st2 #0
  inx
  stx gz_k
  cpx gz_n
  bcs 6f
  jmp .Ls_ent
6:
.Ls_end:
  lda gz_n
  clc
  adc #3
  and #$FC
  cmp gz_r
  bcc 5f
  lda gz_r
5:
  sta gz_r
  ; lo = 64 − R − moon_n
  sec
  lda #64
  sbc gz_r
  sec
  sbc moon_n
  sta gz_k
  ; the old moon's and light's places above the new: emptied (not a boss's)
  ldx cz_t
  lda cz_lo,x
  cmp sat_n
  bcs 7f
  lda sat_n
7:
  sta gz_a
  lda gz_k
  sta cone_mlo
  cmp cz_b0
  bcc 8f
  lda cz_b0
8:
  jsr clr
  lda gz_a
  cmp cz_top
  bcs 9f
  lda cz_top
  sta gz_a
9:
  lda cone_mlo
  jsr clr
  ldx cz_t
  lda cone_mlo
  sta cz_lo,x
  ; the light's entries not used: from 64 − R to 64 − n
  sec
  lda #64
  sbc gz_r
  sta gz_a
  sec
  lda #64
  sbc gz_n
  jmp clr

; the rim's span of row Y into gz_c .. gz_c1 (a row out of the spans or empty: none)
span:
  cpy n_r0
  bcc 1f
  cpy n_r1
  bcs 1f
  lda n_a1,y
  cmp n_b1,y
  bcs 1f
  cmp gz_c
  bcs 2f
  sta gz_c
2:
  lda n_b1,y
  cmp gz_c1
  bcc 1f
  sta gz_c1
1:
  rts


; ---- the list: for each 2×2 tiles the rim reaches (rows in pairs from the background's even row, columns from its
; even column), the cell of its quarters' levels: ec[] its column, ei[] its memo's index | its pair << 4; the memo
; (mq[] the quarters, mpl[]/mph[] its pattern: $FF high none this frame) one spr_dyn a look a frame
build:
  stz cz_cnt
  lda gz_m                ; (the memo kept from list to list while it has room)
  cmp #NM - 1
  bcc 1f
  stz gz_m
1:
  lda n_base
  sta cz_nb
  lda n_base+1
  sta cz_nb+1
  lda n_r0
  and #$FE
  sta cz_rb
  sta gz_row
.Lb_row:
  lda gz_row
  cmp n_r1
  bcc 1f
  rts
1:
  ; the columns: the two rows' rims' least a .. greatest b (a row out of the spans, or empty: none)
  lda #255
  sta gz_c
  stz gz_c1
  ldy gz_row
  jsr span
  iny
  jsr span
  lda gz_c
  cmp gz_c1
  bcc 7f
  jmp .Lb_nrow
7:
  ; from the even column of the background: (n_base + c) even
  clc
  adc n_base
  and #1
  eor #$FF
  sec
  adc gz_c               ; (c − its oddness)
  sta gz_c
  jsr rowv
  lda #$FF
  sta gz_lq
.Lb_cell:
  lda gz_c
  cmp gz_c1
  bcc 7f
  jmp .Lb_nrow
7:
  jsr quarters
  bne 7f
  jmp .Lb_ncell
7:
  ; its memo (the last look first)
  cmp gz_lq
  bne 8f
  ldx gz_lx
  bra 3f
8:
  sta gz_lq
  ldx #0
1:
  cpx gz_m
  bcs 2f
  cmp mq,x
  beq 10f
  inx
  bra 1b
10:
  ldy mph,x
  cpy #$FF
  bne 3f
  stx gz_a                ; (its slot gone, or none: again)
  bra 11f
2:
  cpx #NM
  bcc 9f
  lda #$FF
  sta gz_lq
  jmp .Lb_ncell
9:
  sta mq,x
  inc gz_m
  stx gz_a
11:
  ldx #$C0
  jsr spr_dyn
  ldy gz_a
  cpx #$FF
  bne 4f
  cmp #$FF
  bne 4f
  sta mph,y              ; (no room this frame)
  tya
  tax
  bra 3f
4:
  sta gz_v
  stx gz_v+1
  asl a
  sta mpl,y
  txa
  rol a
  sta mph,y
  lda spr_slot
  sta ms,y
  lda spr_fresh
  beq 5f
  jsr make
5:
  ldx gz_a
3:
  stx gz_lx
  lda mph,x
  cmp #$FF
  beq .Lb_ncell
  ; its entry
  ldy cz_cnt
  cpy #NE
  bcc 6f
  rts
6:
  lda gz_c
  sta ec,y
  sec
  lda gz_row
  sbc cz_rb
  asl a
  asl a
  asl a
  stx gz_a
  ora gz_a
  sta ei,y
  inc cz_cnt
.Lb_ncell:
  inc gz_c
  inc gz_c
  jmp .Lb_cell
.Lb_nrow:
  inc gz_row
  inc gz_row
  jmp .Lb_row

