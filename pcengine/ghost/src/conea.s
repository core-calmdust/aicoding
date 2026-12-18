; GHOST TRAIN (PC Engine): the flashlight's light on the bare sky and through the background's gaps (cone.c): the
; background's tiles take the light by their palettes (beam.c), but colour 0 (the backdrop, the gaps in a tile) has no
; palette to change. There the light is sprites behind the background, drawn to the dot: the cone's three nested levels
; (cone12.s cone_plan: each four half-planes x < v(y) or x ≥ v(y), v = X + D·y px from the lamp) in palette 14's
; colours 13 (the faint edge), 14 (the rim) and 15 (the core), band by band (beam2a.s lc_tab, irq.s).
; The cone is cut into strips 16 rows high (from its top corner, px from the lamp), each a run of 16×16 cells from its
; leftmost dot. A strip's cells are made when the cone changes (its aim, the battery's width and length steps), a
; strip at a time on the frames that have the time for it (from the lamp's side out); between, they are kept by the
; sprite cache (key $C000 | strip << 4 | cell) and put each frame where the lamp is, to the dot.
; Its entries are the last of the sprite table (behind every other sprite): the game's, a boss's, the moon's (moon.c
; puts them where cone_mlo says), then the light's.
.section .bss,"aw",@nobits
.global cn_dl, cn_dh, cn_xl, cn_xm, cn_xh, cn_up, cn_on, cone_mlo, cz_lo
cn_dl: .zero 2 * CNP ; the cone's planes (cone12.s): D: x a row (8.8 px, s16) …
cn_dh: .zero 2 * CNP
cn_xl: .zero 2 * CNP ; X: x at the lamp's row (16.8 px, s24; the pixel's and the row's half steps folded in)
cn_xm: .zero 2 * CNP
cn_xh: .zero 2 * CNP
cn_up: .zero 2 * CNP ; 1: x < v, 0: x ≥ v
                     ; … the background's (beam.c), then the sky's: the cone mirrored (rg_start; its X then the planes
                     ; at the next strip's first column, pvl …)
cn_on: .zero 1       ; the light shows this frame (beam.c beam_cone)
cone_mlo: .zero 1    ; the moon's first entry this frame (moon.c)
cz_lo: .zero 2       ; each table's first entry of the moon's last frame (cone_sata)
.global cz_game
.global cz_kb
cz_kb: .zero 2       ; (0) the old strips' keys' set (none are made now: 0); (1) the outline's ol_n (outline.s)
cz_game: .zero 2     ; the game's cells in the cache (ugame); 1: a strip cut for want of room (conerc.s: made again
                     ; when the light comes on)
.include "src/cone.inc"
.section .rom_bank12,"ax",@progbits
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
  stz z_x+1
  asl a
  rol z_x+1
  asl a
  rol z_x+1
  clc
  adc sat_base
  tay
  lda z_x+1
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
  bne .Ls_on
  ; the light off: its cells kept (touched), while it can come on (beam.c: made meanwhile, to show at once) and the
  ; game's cells have room; else a while (the battery's flicker), then given up
  lda cn_on
  and #8
  beq 5f
  lda #KEEP - 1           ; (the light coming on: cone_sata sees it)
  sta sk_ka
  lda frame8              ; (every 8th frame: spr.c take() has its cells too, when none else)
  and #7
  bne 2f
  jsr trim
2:
  lda frame8              ; (its cells kept, the age frame8 + 1 (spr.c take()), every other frame: looked up by
  lsr a                   ;   their keys once it is on)
  bcc 2f
  jsr cnt
  tax
  lda frame8
  inc a
6:
  dex
  bmi 2f
  ldy sk_sl,x
  cpy nslot
  bcs 6b
  sta slot_age,y
  bra 6b
2:
  jsr keep
  bra 1f
5:
  lda sk_ka
  beq 1f
  dec sk_ka
  bne 3f
  stz sk_ns
  lda #1
  sta sk_new
  bra 1f
3:
  jsr walk
  jsr keep
1:
  stz gz_r
  jmp .Ls_end
.Ls_on:
  ; (just come on, a strip cut meanwhile for want of room: made again, the cut ones only)
  lda sk_ka
  cmp #KEEP
  beq 1f
  lda cz_game+1
  beq 1f
  stz cz_game+1
  lda #1
  sta sk_new
1:
  lda #KEEP
  sta sk_ka
  lda nslot               ; (on: the game short of room as well, the tall stages')
  cmp #64
  bcs 1f
  lda frame8
  and #3
  bne 1f
  jsr trim
1:
  ; a frame with no time left: the table as it was (its last frame but one: the light 2 frames behind, the moon in its
  ; place), when the game's and a boss's entries are below it
  jsr spent
  cmp #CN_SKIP
  bcc 3f
  ldx cz_t
  lda cz_lo,x
  cmp sat_n
  bcc 3f
  cmp cz_top
  bcc 3f
  clc                     ; (none of the light in it, the cone just taken back: put all the same)
  adc moon_n
  cmp #64
  bcs 3f
  lda cz_lo,x
  sta cone_mlo
  jsr cnt                 ; (its cells touched all the same: kept)
  tax
1:
  dex
  bmi 2f
  ldy sk_sl,x
  cpy nslot
  bcs 1b
  lda frame8
  sta slot_age,y
  bra 1b
2:
  rts
3:
6:
  ; the entries: the lamp's place on the screen (x + 32, y + 64 + PY)
  clc
  lda lamp_x
  adc #<(640 + 32)
  sta gz_bx
  lda lamp_x+1
  adc #>(640 + 32)
  sta gz_bx+1
  clc
  lda gz_bx
  adc bg_toff
  sta gz_bx
  lda gz_bx+1
  adc bg_toff+1
  sta gz_bx+1
  sec
  lda gz_bx
  sbc camx
  sta gz_bx
  lda gz_bx+1
  sbc camx+1
  sta gz_bx+1
  clc
  lda lamp_y
  adc #16 + 64
  sta gz_by
  lda lamp_y+1
  adc #0
  sta gz_by+1
  sec
  lda gz_by
  sbc camy
  sta gz_by
  lda gz_by+1
  sbc camy+1
  sta gz_by+1
  ; the strips' entries: min(their cells, the room); the room R: theirs to 4, at most the room; from 64 − R on
  ; (the outline's and the fill's first: outline.s ol_sat puts them after this)
  jsr cnt
  clc
  adc base_pal + 81
  cmp gz_r
  bcc 1f
  lda gz_r
1:
  sta gz_n
  clc
  adc #3
  and #$FC
  cmp gz_r
  bcs 1f
  sta gz_r
1:
  sec
  lda #64
  sbc gz_r
  stz z_x+1
  asl a
  rol z_x+1
  asl a
  rol z_x+1
  clc
  adc sat_base
  tay
  lda z_x+1
  adc sat_base+1
  jsr mawr
  jsr walk
  ; (the cells the room left out: touched by walk, not put)
  jsr keep
.Ls_end:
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
  ; the light's entries not used: from 64 − R + n
  sec
  lda #64
  sbc gz_r
  clc
  adc gz_n
  sta gz_a
  lda #64
  jmp clr
; every 4th frame: the game short of room (its cells this frame, the cone's, its rows' cell, + CN_ROOM: the cache's), the
; farthest strip given up (made again when the light comes on, or the cone anew)
trim:
  jsr ugame
  jsr cnt
  sec
  adc cz_game
  bcs 4f
  adc #CN_ROOM
  bcs 4f
  cmp nslot
  bcc 9f
4:
  ldx sk_ns
  lda sk_dir
  bne 7f
6:
  dex
  bmi 9f
  lda sk_n,x
  beq 6b
  bra 8f
7:
  ldx #$FF
6:
  inx
  cpx sk_ns
  bcs 9f
  lda sk_n,x
  beq 6b
8:
  stz sk_n,x
  lda sk_h,x
  eor #$5A
  sta sk_h,x
  lda #1
  sta cz_game+1
9:
  rts
keep:
  rts
; A: the strips' cells
cnt:
  ldx sk_ns
  lda #0
  clc
1:
  dex
  bmi 2f
  adc sk_n,x
  bra 1b
2:
  rts
; cz_game: the game's cells in the cache (its slots used this frame, not the light's keys $C0xx .. $C4xx)
ugame:
  stz cz_game
  ldx nslot
1:
  dex
  bmi 3f
  lda frame8
  cmp slot_age,x
  bne 1b
  txa
  asl a
  tay
  lda slot_key+1,y
  cmp #$C0
  bcc 2f
  cmp #$C8
  bcc 1b
  inc a                   ; (none: $FF)
  beq 1b
2:
  inc cz_game
  bra 1b
3:
  rts

; ---- the cone made anew, its strips made: at the frame's end (main.c, after every other sprite and the bands), in what
; is left of it (spent(): the light shown from the next frame on; cone_sata only puts what is made)
; ---- each strip's cells: kept (their slots touched; a slot not its cell's any more looked up by its key, a cell gone
; for good: the cone made anew), and the first gz_n put into the table at the VRAM write address (gz_n 0: none put)
walk:
  stz gz_e
  stz gz_i
.Lw_strip:
  ldx gz_i
  cpx sk_ns
  bcc 1f
  rts
1:
  ; the strip's x + 32 (its column), its first cell's y + 64 (upright: the cells down it)
  clc
  lda gz_bx
  adc sk_yl,x
  sta z_x
  lda gz_bx+1
  adc sk_yh,x
  sta z_x+1
  clc
  lda gz_by
  adc sk_xl,x
  sta z_y
  lda gz_by+1
  adc sk_xh,x
  sta z_y+1
  stz gz_c
  lda sk_h,x              ; (its keys' set: bit 0)
  and #1
  ora #$C0
  ora cz_kb
  sta gz_k
.Lw_cell:
  ldx gz_i
  lda gz_c
  cmp sk_n,x
  bcc 1f
  inc gz_i
  jmp .Lw_strip
1:
  ; its slot: the key's still? ($C000 | i << 4 | c)
  ldx gz_e
  cpx #NE
  bcc 1f
  rts
1:
  lda gz_i
  asl a
  asl a
  asl a
  asl a
  ora gz_c
  sta z_k
  ldy sk_sl,x
  cpy nslot
  bcs 2f
  tya
  asl a
  tay
  lda slot_key+1,y
  cmp gz_k
  bne 2f
  lda slot_key,y
  cmp z_k
  beq 3f
2:
  ; (looked up: C, so the walk's state saved)
  lda z_x
  pha
  lda z_x+1
  pha
  lda z_y
  pha
  lda z_y+1
  pha
  lda z_k
  ldx gz_k
  jsr spr_lfind
  sta z_t
  pla
  sta z_y+1
  pla
  sta z_y
  pla
  sta z_x+1
  pla
  sta z_x
  lda z_t
  ldx gz_e
  sta sk_sl,x
  cmp #$FF
  bne 3f
  lda #1                  ; (gone: made anew next frame, its strip too; hidden now)
  sta sk_new
  ldx gz_i
  lda sk_h,x
  eor #$5A
  sta sk_h,x
  lda #$FF
  bra 4f
3:
  ldy sk_sl,x
  lda frame8
  sta slot_age,y
  tya
4:
  ; put? (the first gz_n)
  ldx gz_e
  cpx gz_n
  bcc 1f
  jmp .Lw_next
1:
  cmp #$FF
  beq 7f
  ; its VRAM cell · 2: sc_c0 + s, or sc_r0 + s − sc_nt
  cmp sc_nt
  bcs 5f
  clc
  adc sc_c0
  sta z_o
  lda sc_c0+1
  adc #0
  sta z_o+1
  bra 6f
5:
  sec
  sbc sc_nt
  clc
  adc sc_r0
  sta z_o
  lda #0
  adc #0
  sta z_o+1
6:
  asl z_o
  rol z_o+1
  ; (on the world's lines: 64 + PY − 16 < y < 64 + PY + PH, else 0: hidden)
  lda z_y+1
  bmi 5f
  bne 3f
  lda z_y
  cmp #65
  bcs 6f
  bra 5f
3:
  cmp #1
  bne 5f
  lda z_y
  cmp #36
  bcs 5f
6:
  lda z_y
  sta $0002
  lda z_y+1
  sta $0003
  bra 8f
5:
  st1 #0
  st2 #0
8:
  lda z_x
  sta $0002
  lda z_x+1
  and #3
  sta $0003
  lda z_o
  sta $0002
  lda z_o+1
  sta $0003
  st1 #CPAL
  st2 #0
  bra .Lw_next
7:
  st1 #0
  st2 #0
  st1 #0
  st2 #0
  st1 #0
  st2 #0
  st1 #0
  st2 #0
.Lw_next:
  inc gz_e
  inc gz_c
  clc
  lda z_y
  adc #16
  sta z_y
  bcc 1f
  inc z_y+1
1:
  jmp .Lw_cell


