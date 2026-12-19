; GHOST TRAIN (SFC) — the stage card: a "movie" made from the browser game's own drawing (tools/cards.js,
; claude/sfc-ghost-spec.md §9). Its groups (chains, marquee, the ghost peeking, the ticket, the conductor) are 16×16
; sprites in OBJ palettes 4 and 5 that each frame may give new pieces (uploads) and change cells; the marquee's bulbs
; are palette entries rewritten each frame; palette 4 changes down the screen (HDMA, one colour a line) between the
; marquee's colours and the ticket's. The caption is BG2 rows 30-31 shown in a band where only BG2 is on.
; While a card plays it borrows sprite VRAM (the ghosts' pool, the ring slots, the font, spare pieces), palettes 4-5 and
; HDMA channel 6; when it ends, all is put back (the pool and the font from a copy taken at the stage's start).

CARD_NG = 5                  ; groups at most
CARD_NC = 64                 ; cells a group at most
CG_P4 = 192
CG_P5 = 208
RDVRAML = $2139
OBK = $7FC000                ; the copy of sprite tiles 128-287 (5 KB) and 320-351 (1 KB)
OBK_POOL = 128
OBK_FONT = 320
BAND1 = 17                   ; the caption band's height, one line / two lines
BAND2 = 27

.segment "ZEROPAGE"
cm: .res 4                   ; the movie
cf: .res 4                   ; a frame's record

.segment "BSS"
card_on: .res 2
intro_len: .res 2            ; the intro's frames (the browser's 130 + E: the card's end + 19)
card_t: .res 2
card_T: .res 2
card_fresh: .res 2           ; 1 = the stage's first card (it may use the checkpoint's tiles too)
card_ng: .res 2
card_ncls: .res 2
card_nsw: .res 2
card_con: .res 2             ; caption: first / last frame, lines, tiles, band line, text line, blink until
card_coff: .res 2
card_cln: .res 2
card_cnt: .res 2
card_band: .res 2
card_text: .res 2
card_blink: .res 2
card_bh: .res 2             ; the band's height (one line)
cq_y: .res 2                ; this frame's band: first line, height, text lines, values
cq_h: .res 2
cq_t1: .res 2
cq_t2: .res 2
cq_e: .res 2
cq_tv: .res 2
cq_v: .res 2
cq_n: .res 2
cq_p: .res 2
cq_g: .res 2
cq_ry: .res 2
cq_x0: .res 2
cq_cx: .res 2
cq_cols: .res 2
cq_cc: .res 2
cq_k: .res 2
cq_cv: .res 2
cq_cv2: .res 2
cq_old: .res 2
cq_ci: .res 2
cq_rb: .res 2
cq_gi: .res 2
cq_last: .res 2
cq_p2: .res 2
cq_li: .res 2
cq_nx8: .res 2
cq_x8l: .res 64*2           ; OAM offsets of sprites left of the screen (x bit 8)
cl_n: .res CARD_NG*2        ; a group's shown cells × 2
.segment "HIBSS"
card_pdy: .res 2            ; the NEW ghost plate's own motion this frame (its group: dx flag 2)
card_rp: .res 2             ; frames the ghosts' palettes are put back again after a card (its last HDMA frame)
card_tw: .res 256*2         ; a cell's value → OAM tile and attributes
cc_x: .res CARD_NG*CARD_NC*2  ; a cell's place in its group, its tile now
cc_y: .res CARD_NG*CARD_NC*2
cc_t: .res CARD_NG*CARD_NC*2
cl_list: .res CARD_NG*CARD_NC*2  ; a group's shown cells (word index), 64 a group
cl_pos: .res CARD_NG*CARD_NC*2   ; a shown cell's place in its list (× 2)
.segment "BSS"
card_gx: .res CARD_NG*2
card_gy: .res CARD_NG*2
card_gc: .res CARD_NG*2
card_gd: .res CARD_NG*2
card_cell: .res CARD_NG*CARD_NC
card_cslot: .res 64          ; the caption's BG2 slots
card_fb: .res 2              ; 1 = forced blank (uploads flushed now)
card_rst: .res 2             ; putting the sprite tiles back: steps left
card_dy: .res 2
card_dx: .res 2
card_w: .res 16*2            ; palette 4 this frame
hd6_want: .res 2             ; HDMA channel 6: 0 = COLDATA (the flashlight), 1 = BG2 scroll (the caption)
hd6_cur: .res 2
cw_line: .res 48*2           ; channel 2's writes: line, CGRAM index, colour
cw_cg: .res 48*2
cw_col: .res 48*2
cw_n: .res 2
card_tmp: .res 64
.segment "CODE"

; the VRAM pieces a card may use (sprite tiles): the ring slots, the ghosts' pool, the free double rows above 384 (not
; the items' three), the font's double row, the spare pieces of Stella's, the cart's and the arm's rows, and last
; (a stage's first card only) the checkpoint's
CARD_NSL = (CARD_SLOTS_END - CARD_SLOTS) / 2
CARD_SLOTS:
  .word 96, 98, 100, 102, 104, 106, 108, 110
  .repeat 5, r
  .word 128+r*32, 130+r*32, 132+r*32, 134+r*32, 136+r*32, 138+r*32, 140+r*32, 142+r*32
  .endrep
  .word 390, 392, 394, 396, 398
  .repeat 3, r
  .word 416+r*32, 418+r*32, 420+r*32, 422+r*32, 424+r*32, 426+r*32, 428+r*32, 430+r*32
  .endrep
  .word 320, 322, 324, 326, 328, 330, 332, 334
  .word 10, 12, 14, 42, 44, 46
  .word 66, 68, 70, 72, 74, 76, 78
  .word 288, 290, 292, 294, 296, 298, 300, 302
CARD_SLOTS_END:

; ---- the stage's start (forced blank, all loaded): keep a copy of the tiles a card borrows ----
ObjBackup:
  AI16
  ldx #0
@r: lda OBK_SRC,x
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  sta VMADDL
  A8
  lda #$80
  sta VMAIN
  lda #$81                   ; B → A, two registers
  sta DMAP0
  lda #<RDVRAML
  sta BBAD0
  lda #^OBK
  sta A1B0
  A16
  lda OBK_DST,x
  sta A1T0L
  lda OBK_LEN,x
  sta DAS0L
  lda RDVRAML                ; (the read latch: set by the address write)
  A8
  lda #1
  sta MDMAEN
  A16
  inx
  inx
  cpx #4
  bne @r
  rtl
OBK_SRC: .word OBK_POOL, OBK_FONT
OBK_DST: .word .loword(OBK), .loword(OBK)+160*32
OBK_LEN: .word 160*32, 32*32

; ---- CardStart: A = stage × 2 + (1 after a miss). Forced blank. ----
CardStart:
  AI16
  sta t0
  sta f:jp_card              ; (jp.s CapJa: the Japanese caption's line)
  lda #0
  sta f:jp_capj
  lda #10
  sta f:jp_cd2
  lda #2
  sta f:jp_cgap
  lda t0
  and #1
  eor #1
  sta card_fresh
  lda t0
  asl
  adc t0
  tax
  lda f:CARD_INTRO,x
  sta cm
  lda f:CARD_INTRO+2,x
  and #$FF
  sta cm+2
  ora cm
  bne :+
  stz card_on
  lda #130
  sta intro_len
  rtl
: ldy #0
  lda [cm],y
  and #$FF
  sta card_T
  clc
  adc #19
  ldx card_fresh
  bne :+
  adc #60                    ; (an again card starts at the intro's frame 60)
: sta intro_len
  iny
  lda [cm],y
  and #$FF
  sta card_ng
  iny
  lda [cm],y
  and #$FF
  sta card_ncls
  iny
  lda [cm],y
  and #$FF
  sta card_nsw
  iny
  lda [cm],y
  and #$FF
  sta card_con
  iny
  lda [cm],y
  and #$FF
  sta card_coff
  iny
  lda [cm],y
  and #$FF
  sta card_cln
  iny
  lda [cm],y
  and #$FF
  sta card_cnt
  ldy #78
  lda [cm],y
  and #$FF
  sta card_band
  iny
  lda [cm],y
  and #$FF
  sta card_text
  iny
  lda [cm],y
  and #$FF
  sta card_blink
  iny
  lda [cm],y
  and #$FF
  sta card_bh
  ; the groups
  ldy #82
  ldx #0
@g: lda [cm],y
  sta card_gx,x
  iny
  iny
  lda [cm],y
  sta card_gy,x
  iny
  iny
  lda [cm],y
  and #$FF
  sta card_gc,x
  iny
  lda [cm],y
  and #$FF
  pha                        ; (bits 2-4: a wide group's rows — card_gc's high byte, for CardFit's bands)
  and #$1C
  lsr
  lsr
  xba
  ora card_gc,x
  sta card_gc,x
  pla
  and #3
  sta card_gd,x
  iny
  inx
  inx
  txa
  lsr
  cmp card_ng
  bne @g
  ; cell values → tile | attributes (slot + 1, $80 = palette 5)
  ldx #0
@tw: txa
  lsr
  and #$7F
  beq @t0
  dec a
  cmp #CARD_NSL
  bcs @t0
  asl
  tay
  lda CARD_SLOTS,y
  ora #$3800                 ; priority 3, palette 4
  cpx #$100
  bcc :+
  ora #$0200                 ; palette 5
: bra :+
@t0: lda #0
: sta f:card_tw,x
  inx
  inx
  cpx #$200
  bne @tw
  ; no cells yet; each cell's place in its group (column × 16, row × 16)
  ldx #0
@c: stz card_cell,x
  inx
  inx
  cpx #CARD_NG*CARD_NC
  bne @c
  ldx #0
: stz cl_n,x
  inx
  inx
  cpx #CARD_NG*2
  bne :-
  ldx #0                     ; word index
  ldy #0                     ; group × 2
@pg: lda card_gc,y
  and #$FF
  sta t1
  stz t2                     ; x
  stz t3                     ; y
  stz t4                     ; column
  lda #CARD_NC
  sta t5
@pc: lda t2
  sta f:cc_x,x
  lda t3
  sta f:cc_y,x
  clc
  lda t2
  adc #16
  sta t2
  inc t4
  lda t4
  cmp t1
  bne :+
  stz t4
  stz t2
  lda t3
  clc
  adc #16
  sta t3
: inx
  inx
  dec t5
  bne @pc
  iny
  iny
  cpx #CARD_NG*CARD_NC*2
  bne @pg
  ; palette 5
  lda cm+2
  sta t7
  lda cm
  clc
  adc #8
  tax
  ldy #30
  lda #CG_P5+1
  jsl DmaCgram
  ; the caption: its tiles in BG2 slots, its map rows 30 (31), gold in BG palette 7
  lda card_cnt
  beq @nc
  jsr CapLoad
@nc:
  jsl PlBgLoad               ; (the NEW ghost plate on BG2: plate.s)
  ; frame 0's pieces now
  lda #1
  sta card_fb
  stz card_t
  jsr CardApply
  jsl VqFlush
  stz card_fb
  lda #1
  sta card_on
  stz card_rst
  rtl

; the caption into BG2 (forced blank)
CapLoad:
  .a16
  .i16
  jsl CapJa                  ; (Japanese: its own line, jp.s)
  cmp #0
  beq :+
  rts
: ; slots from the shared stack (1)
  ldx #0
@s: lda st_n+2
  dec a
  sta st_n+2
  asl
  adc st_free+2
  phx
  tax
  lda f:$7F0000,x
  plx
  sta card_cslot,x
  inx
  inx
  txa
  lsr
  cmp card_cnt
  bne @s
  ; the tiles (32 bytes each)
  ldy #74
  lda [cm],y
  clc
  adc cm
  sta t2
  ldx #0
@t: phx
  lda card_cslot,x
  asl
  asl
  asl
  asl                        ; × 16 words (slots count from $0000)
  pha
  lda cm+2
  sta t7
  pla
  ldx t2
  ldy #32
  jsl DmaVram
  lda t2
  clc
  adc #32
  sta t2
  plx
  inx
  inx
  txa
  lsr
  cmp card_cnt
  bne @t
  ; the map rows: 32 entries a line (slot − 256, palette 7)
  ldy #76
  lda [cm],y
  sta t2                     ; (an offset in the movie)
  stz t3                     ; line
@l: ldx #0
  ldy t2
@e: lda [cm],y
  and #$FF
  beq @z
  dec a
  asl
  phx
  tax
  lda card_cslot,x
  plx
  sec
  sbc #256
  ora #$1C00
@z: sta card_tmp,x
  iny
  inx
  inx
  cpx #64
  bne @e
  lda t3
  clc
  adc #30
  asl
  asl
  asl
  asl
  asl
  clc
  adc #VR_MAP2
  ldx #.loword(card_tmp)
  ldy #64
  pha
  lda #^card_tmp
  sta t7
  pla
  jsl DmaVram
  lda t2
  clc
  adc #32
  sta t2
  inc t3
  lda t3
  cmp card_cln
  bne @l
  ; gold
  lda #C_m
  sta card_tmp
  lda #^card_tmp
  sta t7
  lda #113
  ldx #.loword(card_tmp)
  ldy #2
  jsl DmaCgram
  rts

; CardApply: frame card_t's record: pieces to upload, cells to change
CardApply:
  .a16
  .i16
  ldy #72
  lda [cm],y
  sta t0
  lda card_t
  asl
  clc
  adc t0
  tay
  lda [cm],y                 ; the record's offset
  clc
  adc cm
  sta cf
  lda cm+2
  sta cf+2
  lda [cf]
  and #$FF
  sta t5                     ; uploads
  ldy #1
@u: lda t5
  beq @ch
  dec t5
  lda [cf],y                 ; slot
  and #$FF
  asl
  tax
  lda CARD_SLOTS,x
  sta t4                     ; tile
  iny
  lda [cf],y                 ; piece
  iny
  iny
  phy
  pha
  xba
  and #$FF
  clc
  adc #^CARD_BLK
  sta t7
  pla
  and #$FF
  xba
  lsr                        ; × 128
  clc
  adc #$8000
  sta t3
  lda #$80
  sta t6
  lda t4
  jsr ObjVA
  ldx t3
  ldy #64
  jsl VqPush
  lda t4
  clc
  adc #16
  jsr ObjVA
  pha
  lda t3
  clc
  adc #64
  tax
  pla
  ldy #64
  jsl VqPush
  ply
  lda card_fb
  beq @u
  lda vq_n
  cmp #VQ_MAX-4
  bcc @u
  phy
  jsl VqFlush
  stz vq_n
  stz vq_bytes
  ply
  bra @u
@ch: lda [cf],y
  and #$FF
  sta t5
  iny
@c: lda t5
  beq @d
  dec t5
  lda [cf],y                 ; group, cell
  and #$FF
  xba
  lsr
  lsr                        ; × 64
  sta t0
  iny
  lda [cf],y
  and #$FF
  clc
  adc t0
  tax
  iny
  lda [cf],y
  phy
  jsr CellSet
  ply
  iny
  bra @c
@d: rts

; CellSet: X = group × 64 + cell, A = its value (low byte; 0 = empty). Keeps the group's list of shown cells.
CellSet:
  .a16
  .i16
  and #$FF
  sta cq_cv2
  lda card_cell,x
  and #$FF
  sta cq_old
  A8
  lda cq_cv2
  sta card_cell,x
  A16
  txa
  asl
  sta cq_ci                  ; the cell's word index
  txa
  and #$FFC0
  asl
  sta cq_rb                  ; its group's list (bytes)
  txa
  lsr
  lsr
  lsr
  lsr
  lsr
  and #$FFFE
  sta cq_gi                  ; group × 2
  lda cq_cv2
  beq @off
  asl
  tax
  lda f:card_tw,x
  ldx cq_ci
  sta f:cc_t,x
  lda cq_old
  bne @d                     ; (shown already: only its tile)
  ldy cq_gi
  lda cl_n,y
  sta f:cl_pos,x
  clc
  adc cq_rb
  tax
  lda cq_ci
  sta f:cl_list,x
  lda cl_n,y
  inc a
  inc a
  sta cl_n,y
@d: rts
@off: lda cq_old
  beq @d
  ldy cq_gi                  ; the list's last into its place
  lda cl_n,y
  dec a
  dec a
  sta cl_n,y
  clc
  adc cq_rb
  tax
  lda f:cl_list,x
  sta cq_last
  ldx cq_ci
  lda f:cl_pos,x
  sta cq_p2
  clc
  adc cq_rb
  tax
  lda cq_last
  sta f:cl_list,x
  ldx cq_last
  lda cq_p2
  sta f:cl_pos,x
  rts

; ---- each frame (before drawing): the frame's record, or putting things back after the card ----
CardStep:
  AI16
  lda card_on
  bne @on
  lda card_rst
  beq :+
  jsr ObjRestore
: rtl
@on: lda card_t
  beq :+                     ; (frame 0 was applied at the start)
  jsr CardApply
: ; the motion
  ldy #68
  lda [cm],y
  sta t0
  lda card_t
  asl
  adc card_t
  adc t0
  tay
  lda [cm],y
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: sta card_dy
  iny
  lda [cm],y
  sta card_dx
  ; the NEW! tag's group's motion (a word a frame after the T records; its box on BG2 follows it: plate.s) and, at its
  ; frame, palette 5 for the tag (the conductor's colours' places; the chains' and the peeking ghost's kept: cards.js)
  lda card_T
  asl
  adc card_T
  adc t0
  sta t1                     ; the plate's table
  lda card_t
  asl
  adc t1
  tay
  lda [cm],y
  sta f:card_pdy
  lda card_T
  asl
  adc t1
  tay
  lda [cm],y
  and #$FF
  cmp card_t
  bne :+
  iny
  tya
  clc
  adc cm
  tax
  lda cm+2
  sta t7
  ldy #30
  lda #CG_P5+1
  jsl CgPush
: rtl

; after the frame: on to the next, or the end
CardTick:
  AI16
  lda card_on
  bne :+
  lda f:card_rp              ; (the card's per-line colours of its last frame wrote over the restored ones)
  beq @d
  dec a
  sta f:card_rp
  jmp CardPal
: 
  inc card_t
  lda card_t
  cmp card_T
  bcc @d
  jsr CardEnd
@d: rtl

CardEnd:
  .a16
  .i16
  stz card_on
  lda #2
  sta f:card_rp              ; (the ghosts' palettes from the next frame on: this one's sprites are still the card's)
  bra CardEnd2
; the ghosts' palettes back
CardPal:
  jsr CardPal0
  stz bo_pal                 ; (the boss's own into OBJ 5 again when it may)
  stz ck_fl
  rtl
CardPal0:
  .a16
  lda #^SPR_GHOSTS_PAL       ; (a dark stage: the ghosts' darker copy, pack.js)
  sta t7
  ldx #.loword(SPR_GHOSTS_PAL)
  lda st_flags
  and #1
  beq :+
  lda #^SPR_GHOSTS_PAL_DK
  sta t7
  ldx #.loword(SPR_GHOSTS_PAL_DK)
: lda #192
  ldy #64
  jsl CgPush
  rts
CardEnd2:
  .a16
  .i16
  ; the caption's map rows cleared, its slots back on the stack (and the plate's: plate.s)
  ldx #0
: stz card_tmp,x
  inx
  inx
  cpx #64
  bne :-
  jsl PlBgEnd
  lda #^card_tmp
  sta t7
  lda #$80
  sta t6
  lda #VR_MAP2+30*32
  ldx #.loword(card_tmp)
  ldy #64
  jsl VqPush
  lda #VR_MAP2+31*32
  ldx #.loword(card_tmp)
  ldy #64
  jsl VqPush
  ldx #0
@s: cpx card_cnt
  beq @sd
  txa
  asl
  tay
  lda st_n+2
  asl
  adc st_free+2
  phx
  tax
  lda f:jp_capj
  beq :+
  tyx
  lda f:JS,x                 ; (the Japanese caption's slots)
  bra :++
: lda card_cslot,y
: pha
  lda st_n+2
  asl
  adc st_free+2
  tax
  pla
  sta f:$7F0000,x
  plx
  inc st_n+2
  inx
  bra @s
@sd: stz card_cnt
  ; the borrowed sprite tiles: back over the next frames (and the ghosts' past the pool: enemy.s)
  jsl GxCardEnd
  lda #4
  sta card_rst
  lda #$FFFF
  sta cp_pen
  sta cp_pl
  ldx #0
: stz rs_key,x
  inx
  inx
  cpx #RS_MAX*2
  bne :-
  rts

; the copy back, a part a frame (4 steps: the pool in three, the font)
ObjRestore:
  .a16
  .i16
  lda card_rst
  dec a
  sta card_rst
  asl
  tax
  lda #^OBK
  sta t7
  lda #$80
  sta t6
  lda RST_DST,x
  pha
  lda RST_LEN,x
  tay
  lda RST_SRC,x
  tax
  pla
  jsl VqPush
  rts
RST_DST: .word VR_OBJ+OBK_FONT*16, VR_OBJ+(OBK_POOL+108)*16, VR_OBJ+(OBK_POOL+54)*16, VR_OBJ+OBK_POOL*16
RST_SRC: .word .loword(OBK)+160*32, .loword(OBK)+108*32, .loword(OBK)+54*32, .loword(OBK)
RST_LEN: .word 32*32, 52*32, 54*32, 54*32

; ---- the sprites (first in OAM, right after OamBegin: in front of everything). Only the shown cells (the groups'
; lists), in a tight loop with the data bank at $7E: a card is up to ~100 sprites a frame.
CardDraw:
  AI16
  lda card_on
  bne :+
  rtl
: phb
  pea $7E7E
  plb
  plb
  ldx #0                     ; OAM offset (oam_n is 0 here)
  stz cq_nx8
  stz cq_g
  stz t7                     ; (the wide groups' bands, for CardFit)
@g: ldy cq_g
  lda card_gd,y
  cmp #2
  bne @gm
  lda card_gy,y              ; (the plate: its own motion, no dx)
  clc
  adc f:card_pdy
  sta cq_ry
  lda card_gx,y
  sta cq_x0
  bra @gk
@gm: lda card_gy,y
  clc
  adc card_dy
  sta cq_ry
  lda card_gd,y
  beq :+
  lda card_dx
: clc
  adc card_gx,y
  sta cq_x0
@gk: lda cl_n,y
  bne :+
  jmp @ng
: lda card_gc,y              ; (a wide group shown: its rows' band, for CardFit)
  xba
  and #$FF
  beq @gw
  dec a
  asl
  asl
  asl
  asl
  clc
  adc cq_ry
  phx
  ldx t7
  sta f:card_b1,x
  lda cq_ry
  sta f:card_b0,x
  inx
  inx
  stx t7
  plx
@gw: lda cl_n,y
  sta cq_k
  tya
  asl
  asl
  asl
  asl
  asl
  asl                        ; group × 128
  sta cq_li
  clc
  adc cq_k
  sta cq_k                   ; the list's end
@l: ldy cq_li
  lda cl_list,y
  tay
  lda cc_x,y
  clc
  adc cq_x0
  sta cq_cx
  clc
  adc #16
  cmp #256+16
  bcs @nx
  lda cc_y,y
  clc
  adc cq_ry
  sta cq_cc
  clc
  adc #16
  cmp #224+16
  bcs @nx

  lda cc_t,y
  sta oam+2,x
  A8
  lda cq_cx
  sta oam,x
  lda cq_cc
  sta oam+1,x
  A16
  lda cq_cx
  bpl :+
  ldy cq_nx8                 ; (left of the screen: x bit 8, set below)
  cpy #64*2
  bcs :+
  txa
  sta cq_x8l,y
  iny
  iny
  sty cq_nx8
: inx
  inx
  inx
  inx
@nx: lda cq_li
  inc a
  inc a
  sta cq_li
  cmp cq_k
  bne @l
@ng: lda cq_g
  inc a
  inc a
  sta cq_g
  lsr
  cmp card_ng
  beq :+
  jmp @g
: ; the count; the high table: all 16×16 ($AA a byte), the last byte part, then the x bits
  txa
  lsr
  lsr
  sta oam_n
  sta f:card_nspr            ; (CardFit: these first)
  lda t7
  sta f:card_nb
  txa
  lsr
  lsr
  lsr
  lsr
  sta cq_k                   ; whole bytes
  lda oam_n
  and #3
  tax
  ldy #0
  A8
  lda #$AA
@hf: cpy cq_k
  bcs :+
  sta oam+512,y
  iny
  bra @hf
: lda f:HB_PART,x
  sta oam+512,y
  A16
  ldy #0
@hx: cpy cq_nx8
  bcs @hd
  lda cq_x8l,y               ; OAM offset = n × 4
  lsr
  lsr
  pha
  and #3
  tax
  pla
  lsr
  lsr
  phy
  tay
  A8
  lda f:HB_X8,x
  ora oam+512,y
  sta oam+512,y
  A16
  ply
  iny
  iny
  bra @hx
@hd: plb
  rtl
HB_PART: .byte $00, $02, $0A, $2A
HB_X8: .byte $01, $04, $10, $40

; ---- HDMA (after the game's tables are built): palette 4 down the screen; the caption's band ----
CardHdma:
  AI16
  lda card_on
  bne :+
  lda f:dk_sw                ; (a dark stage's frame: channel 6 is its colour math, beam.s DarkFix)
  beq @z
  lda #3
@z: sta hd6_want
  rtl
: ; palette 4 at the top: fixed colours and this frame's bulbs
  ldy #70
  lda [cm],y
  sta t0
  lda card_t
  ldx card_ncls
  jsl MulU8                  ; t × classes
  asl
  clc
  adc t0
  sta t0                     ; this frame's class colours
  ldx #2
  ldy #38
@i: lda [cm],y
  bpl :+
  and #$FF
  asl
  phy
  clc
  adc t0
  tay
  lda [cm],y
  ply
: sta card_w,x
  iny
  iny
  inx
  inx
  cpx #32
  bne @i
  ; the swaps above line 15 fold into it
  lda card_ng
  asl
  sta t1
  asl
  adc t1
  adc #82
  sta t1                     ; the swaps' offset
  tay
  ldx card_nsw
@f: beq @fd
  lda [cm],y
  clc
  adc card_dy
  cmp #15
  bpl @fd                    ; (in order: the rest are lower)
  iny
  iny
  lda [cm],y
  and #$FF
  asl
  phx
  tax
  iny
  lda [cm],y
  sta card_w,x
  plx
  iny
  iny
  dex
  bra @f
@fd: sty t2                  ; the first swap left
  stx t3                     ; how many left
  ; the writes: lines 0-14 palette 4, then the swaps, then the HUD's bottom colours
  ldx #0
@w0: txa
  lsr
  sta cw_line,x
  inc a
  clc
  adc #CG_P4
  sta cw_cg,x
  lda card_w+2,x
  sta cw_col,x
  inx
  inx
  cpx #30
  bne @w0
  ldy t2
@w1: lda t3
  beq @w2
  dec t3
  lda [cm],y
  clc
  adc card_dy
  cmp #199
  bpl @w2
  cmp cw_line-2,x
  beq :+
  bpl :++
: lda cw_line-2,x            ; (never two on a line)
  inc a
: sta cw_line,x
  iny
  iny
  lda [cm],y
  and #$FF
  clc
  adc #CG_P4
  sta cw_cg,x
  iny
  lda [cm],y
  sta cw_col,x
  iny
  iny
  inx
  inx
  bra @w1
@w2: ldy #0
@w3: lda #200
  clc
  adc HUDB_Y,y
  and #$FF
  sta cw_line,x
  lda HUDB_CG,y
  and #$FF
  sta cw_cg,x
  phx
  tya
  asl
  tax
  lda HUDB_SRC,x
  tax
  lda a:0,x
  plx
  sta cw_col,x
  inx
  inx
  iny
  cpy #5
  bne @w3
  stx cw_n
  ; the table (channel 2: count, CGADD, CGADD, colour): each write holds until the next one's line
  ldy #0
  ldx hd_set
@e: tya
  inc a
  inc a
  cmp cw_n
  bcc :+
  lda #1                     ; the last
  bra @e1
: lda cw_line+2,y
  sec
  sbc cw_line,y
@e1: cmp #128
  bcc @e2
  sbc #127
  pha
  lda #127
  jsr @ent
  pla
  bra @e1
@e2: jsr @ent
  iny
  iny
  cpy cw_n
  bne @e
  A8
  lda #0
  sta f:hd_bg2,x
  A16
  jmp CapHdma
@ent: A8                     ; A = lines, Y = the write; X on
  sta f:hd_bg2,x
  lda cw_cg,y
  sta f:hd_bg2+1,x
  sta f:hd_bg2+2,x
  A16
  lda cw_col,y
  sta f:hd_bg2+3,x
  txa
  clc
  adc #5
  tax
  rts
HUDB_Y: .byte 0, 1, 2, 3, 4

; ---- the caption: a band of colour '1' where only BG2 shows (its text lines; rows 30-31 by channel 6's scroll) ----
CapHdma:
  .a16
  .i16
  lda #1
  sta hd6_want               ; channel 6 is BG2's scroll while a card plays
  lda card_t
  cmp card_con
  bcc @plain
  cmp card_coff
  bcc @cap
@plain:                      ; no caption: BG2's own scroll all the way (or the NEW! plate's band: plate.s)
  jsl PlHdma
  bcc :+
  rtl
: ldx hd_set
  lda #1
  ldy #0
  jsr @s6
  A8
  lda #0
  sta f:hd_col,x
  A16
  rtl
@cap: ; the band: one line, or two (5 lines up, 10 longer)
  lda card_band
  sta cq_y
  lda card_bh
  sta cq_h
  lda card_text
  sta cq_t1
  lda card_cln
  cmp #2
  bcc :+
  lda f:jp_cd2               ; (two lines 10 apart; the Japanese line's two rows 8)
  lsr
  sta cq_n
  lda cq_y
  sec
  sbc cq_n
  sta cq_y
  lda cq_h
  clc
  adc f:jp_cd2
  sta cq_h
  lda cq_t1
  sec
  sbc cq_n
  sta cq_t1
: lda cq_t1
  clc
  adc f:jp_cd2
  sta cq_t2
  ; the text shows (BG2), or blinks off
  lda #$02
  sta cq_tv
  lda card_t
  cmp card_blink
  bcs :+
  and #2
  beq :+
  stz cq_tv
: ; --- TM
  ldx hd_set
  A8
  lda #8
  sta f:hd_tm,x
  sta f:hd_tm+2,x
  lda #$14
  sta f:hd_tm+1,x
  lda #$04
  sta f:hd_tm+3,x
  A16
  inx
  inx
  inx
  inx
  lda #$17
  sta cq_v
  lda cq_y
  sec
  sbc #16
  jsr @tm
  stz cq_v
  lda cq_t1
  sec
  sbc cq_y
  jsr @tm
  lda cq_tv
  sta cq_v
  lda #8
  jsr @tm
  lda card_cln
  cmp #2
  bcc :+
  stz cq_v
  lda f:jp_cgap
  jsr @tm
  lda cq_tv
  sta cq_v
  lda #8
  jsr @tm
  lda cq_t2
  bra :++
: lda cq_t1
: clc
  adc #8                     ; the text's end
  sta cq_e
  stz cq_v
  lda cq_y
  clc
  adc cq_h
  sec
  sbc cq_e
  jsr @tm
  lda #$17
  sta cq_v
  lda #215
  sec
  sbc cq_y
  sbc cq_h
  jsr @tm
  lda #$14
  sta cq_v
  lda #9
  jsr @tm
  A8
  lda #0
  sta f:hd_tm,x
  A16
  ; --- the backdrop: black, the sky down to the band, the band ('1'), the sky on, the separator, black
  lda hv_sky
  clc
  adc #16
  bpl :+
  lda #0
: cmp #41
  bcc :+
  lda #41
: asl
  asl
  clc
  adc #8
  adc grad_p
  sta cq_p                   ; line 16's sky
  ldx hd_set
  lda #16
  sta cq_n
  lda grad_p
  jsr @bk1
  lda cq_y
  sec
  sbc #16
  jsr @bk
  lda cq_h
  sta cq_n
  lda grad_p
  clc
  adc #8+240*4
  jsr @bk1
  lda cq_h
  asl
  asl
  clc
  adc cq_p
  sta cq_p
  lda #215
  sec
  sbc cq_y
  sbc cq_h
  jsr @bk
  lda #1
  sta cq_n
  lda grad_p
  clc
  adc #4
  jsr @bk1
  lda #8
  sta cq_n
  lda grad_p
  jsr @bk1
  A8
  lda #0
  sta f:hd_back,x
  A16
  ; --- channel 6: BG2's scroll, rows 30 (and 31) on the text lines (VOFS = the row's y − the line − 1)
  ldx hd_set
  lda cq_t1
  ldy #0
  jsr @s6
  lda #239
  sec
  sbc cq_t1
  sta cq_v
  lda #8
  ldy #1
  jsr @s6
  lda card_cln
  cmp #2
  bcc :+
  lda f:jp_cgap
  beq :+
  ldy #0
  jsr @s6
: lda card_cln
  cmp #2
  bcc :+
  lda #247
  sec
  sbc cq_t2
  sta cq_v
  lda #8
  ldy #1
  jsr @s6
: lda #1
  ldy #0
  jsr @s6
  A8
  lda #0
  sta f:hd_col,x
  A16
  rtl
; TM: A lines (0 none) of cq_v
@tm: cmp #0
  beq @tmd
  cmp #128
  bcc :+
  sbc #127
  pha
  lda #127
  jsr @tm1
  pla
  bra @tm
: jsr @tm1
@tmd: rts
@tm1: A8
  sta f:hd_tm,x
  lda cq_v
  sta f:hd_tm+1,x
  A16
  inx
  inx
  rts
; the backdrop, one entry: cq_n lines (≤ 127) of the colour at A
@bk1: pha
  A8
  lda cq_n
  sta f:hd_back,x
  A16
  pla
  sta f:hd_back+1,x
  inx
  inx
  inx
  rts
; the backdrop: A lines of the sky from cq_p on (repeat: a colour a line), cq_p moves down
@bk: cmp #0
  beq @bkd
  cmp #128
  bcc :+
  sbc #127
  pha
  lda #127
  jsr @bk2
  pla
  bra @bk
: jsr @bk2
@bkd: rts
@bk2: sta cq_n
  A8
  ora #$80
  sta f:hd_back,x
  A16
  lda cq_p
  sta f:hd_back+1,x
  lda cq_n
  asl
  asl
  clc
  adc cq_p
  sta cq_p
  inx
  inx
  inx
  rts
; channel 6: A lines (split at 127); Y = 0: BG2's own scroll, 1: (0, cq_v)
@s6: cmp #0
  beq @s6d
  cmp #128
  bcc :+
  sbc #127
  pha
  lda #127
  jsr @s61
  pla
  bra @s6
: jsr @s61
@s6d: rts
@s61: A8
  sta f:hd_col,x
  A16
  cpy #0
  bne :+
  lda sh_bg2h
  sta f:hd_col+1,x
  lda sh_bg2v
  sta f:hd_col+3,x
  bra :++
: lda #0
  sta f:hd_col+1,x
  lda cq_v
  sta f:hd_col+3,x
: txa
  clc
  adc #5
  tax
  rts

; ---- CardFit: the board and the ticket whole. The PPU fetches at most 34 sprite tiles a line and, past that, leaves
; out the tiles of the sprites first in OAM: the card's (the ticket's lower half went missing where the cart and the
; ghosts ran behind it, こあ 2026-12-18). A wide group (the board, the ticket: tools/cards.js; the NEW! plate's band on BG2 too) takes 24
; and more of them a line, so the sprites after the card's on its rows are hidden while it shows (behind it anyway, or
; beside it for a moment). CardDraw gives the rows (card_b0 / card_b1: the top and bottom rows' y, card_nb × 2).
; (Counting each line's tiles took the card's frames past their time.) ----
card_nspr = $7FDFF0          ; the card's sprites this frame (first in OAM; bank $7F's spare block, after PC_G)
card_nb = $7FDFF2
card_b0 = $7FDFF4            ; 3 words
card_b1 = $7FDFFA            ; 3 words
.segment "CODE1"
.macro CF_PAIR li, hi, lj, hj ; (bands i, j overlapping or touching, both there: j into i, j emptied)
.local cx
  lda lj
  cmp hj
  bpl cx
  lda li
  cmp hi
  bpl cx
  lda hi
  cmp lj
  bmi cx
  lda hj
  cmp li
  bmi cx
  lda lj
  cmp li
  bpl :+
  sta li
: lda hj
  cmp hi
  bmi :+
  sta hi
: stz lj
  stz hj
cx:
.endmacro

CardFit:
  AI16
  lda f:pl_vis               ; (the NEW! plate's band on BG2: plate.s; the game's sprites are under it in the browser)
  beq @pv
  lda f:card_nb
  cmp #6
  bcs @pv
  tax
  lda f:pl_b0
  sta f:card_b0,x
  lda f:pl_b1
  sec
  sbc #16
  sta f:card_b1,x
  inx
  inx
  txa
  sta f:card_nb
@pv: lda f:card_nb
  bne :+
  rtl
: stz t3                     ; the bands as sprite tops b0 − 15 … b1 + 16 (end out) in t1/t2, t3/t4, t5/t6; none: 0…0
  stz t4
  stz t5
  stz t6
  lda f:card_b0
  sec
  sbc #15
  sta t1
  lda f:card_b1
  clc
  adc #16
  sta t2
  lda f:card_nb
  cmp #4
  bcc @mg
  lda f:card_b0+2
  sec
  sbc #15
  sta t3
  lda f:card_b1+2
  clc
  adc #16
  sta t4
  lda f:card_nb
  cmp #6
  bcc @mg
  lda f:card_b0+4
  sec
  sbc #15
  sta t5
  lda f:card_b1+4
  clc
  adc #16
  sta t6
@mg: CF_PAIR t1, t2, t3, t4  ; overlapping bands as one (most cards: one run, one test a sprite) — two passes
  CF_PAIR t1, t2, t5, t6
  CF_PAIR t3, t4, t5, t6
  CF_PAIR t1, t2, t3, t4
  CF_PAIR t1, t2, t5, t6
  CF_PAIR t3, t4, t5, t6
  lda f:oam_n
  asl
  asl
  sta t7
  lda f:card_nspr
  asl
  asl
  tax
@s: cpx t7
  bcs @d
  lda f:oam+1,x              ; its top (224 on: over the top, as − 32 …)
  and #$FF
  cmp #224
  bcc :+
  ora #$FF00
: cmp t1
  bmi @a
  cmp t2
  bmi @h
@a: cmp t3
  bmi @b
  cmp t4
  bmi @h
@b: cmp t5
  bmi @n
  cmp t6
  bpl @n
@h: A8
  lda #240
  sta f:oam+1,x
  A16
@n: inx
  inx
  inx
  inx
  bra @s
@d: rtl
.segment "CODE"
