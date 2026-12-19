; GHOST TRAIN (SFC) — STAGE CLEAR: the tally at the station (game.js tally / stepClear / drawClear).
; claude/sfc-ghost-spec.md §13. The data is tools/tally.js's (TL_*). The bulb sign and the ticket are an overlay on BG2:
; its own map (VR_OV) and tiles from the sprite area (BG2's tile base at $4000 sees OBJ tile n as tile 512 + n). HDMA
; channel 0 switches BG2's map and tile base on the overlay's lines, channel 6 scrolls them, channel 5 sets the colour
; math that dims the world (half toward colour '1', or a grey taken off while it fades in), channel 2 swaps one colour
; of palette 7 on the sign's lines. The sprites (sheet ghost, sparks, chains, conductor, torn rings, the stamp's slam)
; are pieces at priority 3 over it; the game's own sprites drop to priority 2, under the overlay.

TLH = TL_HDR
VR_OV = $7C00                ; the overlay's map, 32 × 29 (OBJ tiles 448-505)
OV_ROWS = 29
OV_P7 = $3E00                ; a map entry: priority, palette 7, tile 512 + (the slot added)
OV_P6 = $3A00
TL_F0 = 30                   ; the sign's first frame
TL_NJ = 256                  ; the upload jobs' ring
TL_T = 400                   ; frames in TL_TAB
; the rows (game.js tally)
RK_TK = 0
RK_GH = 1
RK_BT = 2
RK_TB = 3
RK_TO = 4
RK_GB = 5
RK_AT = 6
RK_NM = 7
RK_PF = 8                    ; (the bonus stage: PERFECT!)
; the glyphs' colours (tools/tally.js TEXT_COLS)
TC_LBL = 0
TC_BON = 1
TC_F = 2
TC_Q = 3
TC_A = 4
TC_R = 5
TC_N = 6
TC_E = 7
; the overlay's runs of lines (HDMA)
RN_HUD = 0
RN_ON = 1                    ; the world, sprites dimmed too
RN_OFF = 2                   ; the world, sprites not (the tally's sprites are there)
RN_OV = 3                    ; the overlay
RN_MAX = 40

.segment "BSS"
tl_on: .res 2
tl_t: .res 2
tl_n: .res 2                 ; rows
tl_i: .res 2                 ; rows added
tl_stamp: .res 2             ; NO MISS: the stamp
tl_tend: .res 2              ; 90 + 24n + 10
tl_sy: .res 2                ; the sign's top line
tl_ty: .res 2                ; the ticket's top line
tl_th: .res 2
tl_foot: .res 2
tl_lv: .res 2
tl_dimh: .res 2
tl_sm: .res 2
tl_rw: .res 2
tl_wk: .res 2
tl_dn: .res 2
TL_ND = 128
tl_cb: .res 16
dm_end: .res 2
tl_lvs: .res 2               ; the dim applied ($FFFF none)
tl_nr: .res 2                ; A  NEXT RIDE shown
tl_dry: .res 2               ; 1: texts only take their glyphs (no map writes)
tl_gn: .res 2                ; glyph slots taken
tl_cd: .res 4                ; COLDATA's three writes (NMI)
tl_o0: .res 2                ; OAM: the tally's sprites end here
tl_tab: .res 2               ; this frame's row of TL_TAB
tl_tw: .res 256              ; a picture piece's tile byte → OAM tile and attributes
tl_keys: .res 32             ; what each HDMA buffer was built for (two × 8 words)
tl_key: .res 16
tl_hn: .res 2                ; the buffer built last (NMI shows it: tl_hs)
tl_hs: .res 2
h6a: .res 2
tl_mid: .res 4                ; BG2's scroll for the mid's lines (written by the NMI)
h5w: .res 8
tl_rk: .res 16
tl_r1: .res 16
tl_r2: .res 16
tl_rv: .res 16
tl_s: .res 32                ; a string being built
tl_drow: .res 32             ; overlay rows to upload
tl_jh: .res 2
tl_jt: .res 2
tl_p6: .res 32
tl_tiers: .res 2             ; tiers (ghost bonus)
tn_buf: .res 8
tn_k: .res 2
tx_cell: .res 2
tx_col: .res 2
tx_pal: .res 2
tx_i: .res 2
ge_ci: .res 2
ge_va: .res 2
jp_open: .res 2
jp_va: .res 2
jp_ve: .res 2
jp_src: .res 2
jp_se: .res 2
jp_bk: .res 2
jp_len: .res 2
jp_k: .res 2
jp_lim: .res 2
pc_x: .res 2
pc_y: .res 2
pc_n: .res 2
pt_n: .res 2
pt_base: .res 2
pt_slots: .res 2
pt_cell: .res 2
bf_s: .res 2
bf_d: .res 2
bf_n: .res 2
ck_s: .res 2
tq0: .res 2
tq1: .res 2
tq2: .res 2
tq3: .res 2
ra_l: .res 2
ra_k: .res 2
ra_v: .res 2
rn_n: .res 2                 ; × 2
rn_l: .res RN_MAX*2
rn_k: .res RN_MAX*2
rn_v: .res RN_MAX*2
hw0: .res 2
hw5: .res 2
hw6: .res 2
hmode: .res 2
dm_r: .res 32                ; the sprites' dim: a channel's 32 levels, blended
dm_g: .res 32
dm_b: .res 32
cw_n2: .res 2
cw_l2: .res 16*2
cw_i2: .res 16*2
cw_c2: .res 16*2
.segment "HIBSS"
ov_map: .res OV_ROWS*32*2
tl_gmap: .res 8*64*2         ; (colour, character) → its slot (0 = not yet)
tj_va: .res TL_NJ*2
tj_src: .res TL_NJ*2
tj_bk: .res TL_NJ*2
td_va: .res TL_ND*2           ; jobs kept back
td_src: .res TL_ND*2
td_bk: .res TL_ND*2
tl_spal: .res 128            ; sprite palettes 0-3, dimmed
tl_hb: .res $800             ; the tally's HDMA, two buffers: +0 channel 0 (BG2SC..BG12NBA), +$100 channel 6 (BG2 scroll),
                             ; +$200 channel 5 (CGWSEL ×2, CGADSUB ×2), +$300 channel 2 (CGRAM)
.segment "CODE"

TL_LBL: .word .loword(L_TK), .loword(L_GH), .loword(L_BT), .loword(L_TB), .loword(L_TO), .loword(L_GB), .loword(L_AT), .loword(L_NM), .loword(L_PF)
L_TK: .byte "TICKETS", 0
L_GH: .byte "GHOSTS", 0
L_BT: .byte "BATTERY", 0
L_TB: .byte "TIME BONUS", 0
L_TO: .byte "TIME OVER", 0
L_GB: .byte "GHOST BONUS", 0
L_AT: .byte "ALL TICKETS", 0
L_NM: .byte "NO MISS", 0
L_PF: .byte "PERFECT!", 0
L_NX: .byte "A  NEXT RIDE", 0
L_TIME: .byte "TIME ", 0
L_PAR: .byte "PAR ", 0
SPRPAL_LO: .word .loword(SPR_STELLA_PAL), .loword(SPR_CART_PAL), .loword(SPR_ARM_PAL)
SPRPAL_BK: .word ^SPR_STELLA_PAL, ^SPR_CART_PAL, ^SPR_ARM_PAL
SPRPAL_N: .word 32, 16, 16

; ======================================================================================================================
; the frame's step (StepClear)
TallyStep:
  AI16
  lda mt
  sta tl_t
  cmp #1
  bne :+
  jsr TallyStart
: jsr TlGeom
  lda tl_t
  cmp #16
  bne :+
  jsr TlPals
: jsr TlDimStep
  lda tl_t
  cmp #23
  bne :+
  lda #2                     ; the sign's first cells (shown from t 30)
  sta tl_sm
  lda #0
  jsr TlSignF
: lda tl_t
  cmp #TL_F0
  bcc :+
  jsr TlSign
: lda tl_t                   ; the ticket's preparation, a step a frame from t 2
  cmp #2
  bcc :+
  jsr TlWork
  ; a row added: t > 90, every 24 frames
: lda tl_t
  cmp #91
  bcc @st
  lda tl_i
  cmp tl_n
  bcs @st
  lda tl_t
  ldx #24
  jsr DivU8
  cpx #0
  bne @st
  SFX SFX_TALLY
  jsr TlAdd
@st: ; the stamp: its slam's tiles, then at rest on the paper
  lda tl_stamp
  beq @nx
  lda tl_tend
  sec
  sbc #4
  cmp tl_t
  bne :+
  jsr TlSlamUp
: lda tl_tend
  clc
  adc #6
  cmp tl_t
  bne @nx
  jsr TlStampRest
@nx: ; A  NEXT RIDE, blinking
  lda tl_i
  cmp tl_n
  bcc @up
  lda tl_tend
  clc
  adc #20
  cmp tl_t
  bcs @up
  lda tl_t
  lsr
  lsr
  lsr
  lsr
  and #1
  cmp tl_nr
  beq @up
  sta tl_nr
  jsr TlNext
@up: lda tl_t
  cmp #16
  beq :+
  cmp #56
  bne :++
: jsr JobLate
: jsr JobPump
  jsr TlFlush
  ; the end: on its own, or A once every row is in
  lda tl_n
  asl
  asl
  asl
  sta t0
  asl
  adc t0                     ; 24n
  clc
  adc #90+120
  cmp tl_t
  bcc @end
  lda tl_t
  cmp #121
  bcc @r
  lda tl_i
  cmp tl_n
  bcc @r
  lda pad_new
  and #PAD_A|PAD_B|PAD_START
  beq @r
@end: stz tl_on
  stz hd6_want
  lda stage
  cmp #16
  bcc :+
  stz stage                  ; (after the bonus stage: the next round from stage 1)
  inc round
  bra @nx2
: inc stage
  lda stage
  cmp #16
  bcc @nx2
  jsl StoryEnding            ; the ending (story.s), then the bonus stage GHOST PARADE (stage 16)
  lda f:gm                   ; (EASY: one round, THE END, then the name entry)
  cmp #GM_EASY
  bne @nx2
  jsl StoryTheEnd
  jml AfterGame
@nx2: lda #1
  sta next_st
@r: rts

; the first frame: the rows, a clear overlay, the uploads that can go now (area A: sprites, the ticket's tiles, No.)
TallyStart:
  .a16
  .i16
  lda #1
  sta tl_on
  stz tl_i
  stz tl_nr
  stz tl_dry
  stz tl_gn
  stz tl_jh
  stz tl_jt
  stz tl_dn
  stz jp_open
  lda #16
  sta jp_lim
  lda #$FFFF
  sta tl_lvs
  stz tl_lv
  stz tl_dimh
  stz tl_wk
  ldx #0                     ; colour × the font's characters (the glyphs' order in TL_GLY)
  lda #0
: sta tl_cb,x
  clc
  adc f:TLH+16
  inx
  inx
  cpx #16
  bne :-
  jsr TlRows
  ; a picture piece's tile byte → slot and attributes (priority 3; palette 4, the slam's 5)
  ldx #0
: lda f:TLH+184-2,x
  clc
  adc #$3800
  sta tl_tw,x
  lda f:TLH+688,x
  clc
  adc #$3A00
  sta tl_tw+128,x
  inx
  inx
  cpx #96
  bne :-
  lda #$FFFF
  ldx #0
: sta tl_keys,x
  inx
  inx
  cpx #32
  bne :-
  ; the overlay: all blank
  lda #0
  jsr BaseEnt
  ldx #0
: sta f:ov_map,x
  inx
  inx
  cpx #OV_ROWS*64
  bne :-
  lda #0
  ldx #0
: sta f:tl_gmap,x
  inx
  inx
  cpx #8*64*2
  bne :-
  jsr DirtyAll
  ; the sprites' tiles (1 .. n) → their slots
  lda #1
  sta tq0
@sp: lda tq0
  cmp f:TLH+12
  beq :+
  bcs @ba
: dec a
  asl
  tax
  lda f:TLH+184,x
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  pha
  lda tq0
  asl
  asl
  asl
  asl
  asl
  clc
  adc #.loword(TL_SPRT)
  tax
  pla
  ldy #^TL_SPRT
  jsr JobAdd
  inc tq0
  bra @sp
@ba: ; the ticket's tiles (0 .. nBase - 1)
  stz tq0
@bt: lda tq0
  cmp f:TLH+14
  bcs @no
  asl
  tax
  lda f:TLH+248,x
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  pha
  lda tq0
  asl
  asl
  asl
  asl
  asl
  clc
  adc #.loword(TL_BGT)
  tax
  pla
  ldy #^TL_BGT
  jsr JobAdd
  inc tq0
  bra @bt
@no: ; this stage's No.: its tiles (its cells go in with the ticket)
  jsr NoPtr
  ldy #0
  lda [p0],y
  and #$FF
  sta t0
  asl
  adc t0                     ; 3n
  inc a
  tay
  lda #.loword(TLH+440)
  sta pt_slots
  jmp PatchTiles

; p0 = this stage's No. patch
NoPtr:
  .a16
  .i16
  lda stage
  cmp #16
  bcc :+
  lda #6                     ; (the bonus stage: No.7)
: asl
  tax
  lda f:TL_NO,x
  clc
  adc #.loword(TL_NO)
  sta p0
  lda #^TL_NO
  sta p0+2
  rts

; SgF: X = a frame of the sign × 2 → p0 its record (the bonus stage's sign: PARADE OVER, tools/tally.js); clobbers Y
SgF:
  .a16
  .i16
  lda stage
  cmp #16
  bcs @b
  lda #.loword(TL_SIGNF)
  sta p0
  lda #^TL_SIGNF
  bra @c
@b: lda #.loword(TL_SIGNF2)
  sta p0
  lda #^TL_SIGNF2
@c: sta p0+2
  txy
  lda [p0],y
  clc
  adc p0
  sta p0
  rts
; SgT: A + the sign's tiles (loword); SgTB: A = their bank
SgT:
  .a16
  pha
  lda stage
  cmp #16
  pla
  bcs :+
  clc
  adc #.loword(TL_SIGNT)
  rts
: clc
  adc #.loword(TL_SIGNT2)
  rts
SgTB:
  .a16
  lda stage
  cmp #16
  bcs :+
  lda #^TL_SIGNT
  rts
: lda #^TL_SIGNT2
  rts

; PatchTiles: p0 / Y at a patch's tile count; its tiles → the slots at TLH offset pt_slots (absolute: .loword(TLH+o))
PatchTiles:
  .a16
  .i16
  lda [p0],y
  and #$FF
  beq @d
  sta pt_n
  iny
  stz tq1
@t: lda tq1
  asl
  clc
  adc pt_slots
  sec
  sbc #.loword(TLH)
  tax
  lda f:TLH,x                ; its slot → VRAM
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  sta tq2
  tya                        ; its bytes
  clc
  adc p0
  tax
  phy
  lda p0+2
  and #$FF
  tay
  lda tq2
  jsr JobAdd
  ply
  tya
  clc
  adc #32
  tay
  inc tq1
  dec pt_n
  bne @t
@d: rts

; the rows (game.js tally): binary values; TIME OVER goes in at 3, taking back at most what the others add
TlRows:
  .a16
  .i16
  stz tl_n
  stz tl_stamp
  lda stage                  ; the bonus stage (game.js tallyBonus): GHOSTS × 500, PERFECT! 20000 when every one
  cmp #16
  bcc @nb
  lda caught
  ldx #RK_GH
  ldy #500
  jsr RowAdd
  lda caught
  cmp st_total
  bcc :+
  lda #1
  ldx #RK_PF
  ldy #20000
  jsr RowAdd
  lda #2
  sta tl_stamp
: jmp @g
@nb:
  lda tickets
  ldx #RK_TK
  ldy #100
  jsr RowAdd
  lda caught
  ldx #RK_GH
  ldy #50
  jsr RowAdd
  lda bat
  clc
  adc #128
  xba
  and #$FF
  ldx #RK_BT
  ldy #10
  jsr RowAdd
  lda st_par
  sec
  sbc t_sec
  beq :+
  bmi :+
  ldx #RK_TB
  ldy #200
  jsr RowAdd
: ; the ghost bonus: tiers k with uniq ≥ max(1, ceil(total × (k + 1) / 5))
  stz tl_tiers
  lda st_total
  sta tq0
@k: lda tq0
  clc
  adc #4
  ldx #5
  jsr DivU8
  cmp #0
  bne :+
  lda #1
: cmp uniq
  beq :+
  bcs @kd
: inc tl_tiers
  lda tq0
  clc
  adc st_total
  sta tq0
  lda tl_tiers
  cmp #5
  bcc @k
@kd: lda tl_tiers
  beq @at
  ldx tl_n                   ; 1000 × (1 + .. + k) = 500 k (k + 1)
  txa
  asl
  tax
  lda #RK_GB
  sta tl_rk,x
  lda tl_tiers
  sta tl_r1,x
  stz tl_r2,x
  inc a
  sta m_a
  lda tl_tiers
  sta m_b
  jsr MulU16
  lda m_r
  sta m_a
  lda #500
  sta m_b
  jsr MulU16
  ldx tl_n
  txa
  asl
  tax
  lda m_r
  sta tl_rv,x
  inc tl_n
@at: ldy #62                 ; every ticket of the stage
  lda [hdr],y
  beq @nm
  sta tq0
  lda tickets
  cmp tq0
  bcc @nm
  lda #1
  ldx #RK_AT
  ldy #5000
  jsr RowAdd
@nm: lda miss
  bne @ov
  lda #1
  ldx #RK_NM
  ldy #5000
  jsr RowAdd
  lda #1
  sta tl_stamp
@ov: lda t_sec
  sec
  sbc st_par
  beq :+
  bpl :++
: jmp @g
: cmp #655
  bcc :+
  lda #655
: sta tq1                    ; over (s)
  sta m_a
  lda #100
  sta m_b
  jsr MulU16
  lda m_r
  sta tq2                    ; over × 100
  ; the positive rows' sum
  stz tq3
  ldx #0
: cpx tl_n
  beq :+
  txa
  asl
  tay
  lda tl_rv,y
  clc
  adc tq3
  sta tq3
  inx
  bra :-
: lda tq2
  cmp tq3
  bcc :+
  lda tq3
: sta tq2                    ; the penalty
  beq @g
  ; rows 3.. one down, TIME OVER at 3
  lda tl_n
  asl
  tax
@mv: cpx #3*2
  beq :+
  lda tl_rk-2,x
  sta tl_rk,x
  lda tl_r1-2,x
  sta tl_r1,x
  lda tl_r2-2,x
  sta tl_r2,x
  lda tl_rv-2,x
  sta tl_rv,x
  dex
  dex
  bra @mv
: lda #RK_TO
  sta tl_rk+6
  lda tq1
  sta tl_r1+6
  lda #100
  sta tl_r2+6
  lda tq2
  sta tl_rv+6
  inc tl_n
@g: ; the ticket's size, the end of the rows
  lda tl_n
  asl
  asl
  sta t0
  asl
  adc t0                     ; 12n
  sta t0
  clc
  adc #54
  sta tl_th
  lda t0
  clc
  adc #35
  sta tl_foot
  lda t0
  asl                        ; 24n
  clc
  adc #100
  sta tl_tend
  rts

; RowAdd: A = count, X = kind, Y = each
RowAdd:
  .a16
  .i16
  sta m_a
  sty m_b
  lda tl_n
  asl
  phx
  tax
  pla
  sta tl_rk,x
  lda m_a
  sta tl_r1,x
  lda m_b
  sta tl_r2,x
  phx
  jsr MulU16
  plx
  lda m_r
  sta tl_rv,x
  inc tl_n
  rts

; per frame: where the sign and the ticket are (TL_TAB)
TlGeom:
  .a16
  .i16
  lda tl_t
  cmp #TL_T
  bcc :+
  lda #TL_T-1
: asl
  asl
  sta t0
  asl
  adc t0
  sta tl_tab
  tax
  lda f:TL_TAB,x
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: sta tl_sy
  lda f:TL_TAB+1,x
  and #$FF
  clc
  adc #49
  adc tl_sy
  sta tl_ty
  rts

; t 16: the palettes (sprites 4-5, BG 6-7: the ghosts are hidden from now) and the sign's first frame's tiles
TlPals:
  .a16
  .i16
  lda #^TLH
  sta t7
  lda #193
  ldx #.loword(TLH+64)
  ldy #30
  jsl CgPush
  lda #209
  ldx #.loword(TLH+94)
  ldy #30
  jsl CgPush
  lda #97
  ldx #.loword(TLH+124)
  ldy #30
  jsl CgPush
  lda #113
  ldx #.loword(TLH+154)
  ldy #30
  jsl CgPush
  ; the sign's frame 0: its uploads as jobs
  ldx #0
  jsr SgF
  lda f:TLH+6
  asl
  tay
  lda [p0],y
  and #$FF
  beq @d
  sta tq1
  iny
@u: lda [p0],y               ; slot
  and #$FF
  asl
  tax
  lda f:TLH+464,x
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  sta tq2
  iny
  lda [p0],y                 ; tile
  iny
  iny
  asl
  asl
  asl
  asl
  asl
  jsr SgT
  tax
  lda tq2
  phy
  pha
  jsr SgTB
  tay
  pla
  jsr JobAdd
  ply
  dec tq1
  bne @u
@d: rts

; the dim: lv = min(9, round((t - 24) / 2)); below 8 a grey taken off, from 8 half toward '1'. Sprite palettes 0-3
; (which colour math does not reach) are blended toward '1' by the CPU (min(lv, 8) / 16): Stella's on the frame lv
; changes, the cart's and the arm's on the next (then all four go up)
TlDimStep:
  .a16
  .i16
  lda tl_dimh
  beq :+
  stz tl_dimh
  ldx #1
  ldy #3
  lda #64
  jmp @src
: lda tl_t
  sec
  sbc #23
  bpl :+
  lda #0
: lsr
  cmp #9
  bcc :+
  lda #9
: sta tl_lv
  cmp tl_lvs
  bne :+
  rts
: sta tl_lvs
  cmp #8
  bcs @half
  ora #$E0
  A8
  sta tl_cd
  sta tl_cd+1
  sta tl_cd+2
  A16
  bra @spr
@half: lda f:TLH+42
  and #$1F
  ora #$20
  A8
  sta tl_cd
  A16
  lda f:TLH+42
  lsr
  lsr
  lsr
  lsr
  lsr
  and #$1F
  ora #$40
  A8
  sta tl_cd+1
  A16
  lda f:TLH+42
  xba
  lsr
  lsr
  and #$1F
  ora #$80
  A8
  sta tl_cd+2
  A16
@spr: lda tl_lv
  cmp #9
  bcc :+
  lda #8
: sta tq0                    ; a (0-8): out of 16
  lda f:TLH+42
  and #$1F
  ldx #.loword(dm_r)
  jsr DimTab
  lda f:TLH+42
  lsr
  lsr
  lsr
  lsr
  lsr
  and #$1F
  ldx #.loword(dm_g)
  jsr DimTab
  lda f:TLH+42
  xba
  lsr
  lsr
  and #$1F
  ldx #.loword(dm_b)
  jsr DimTab
  lda #1
  sta tl_dimh
  ldx #0
  ldy #1
  lda #0
@src: sta tq3                ; (out index)
  sty dm_end
@s: phx
  txa
  asl
  tax
  lda SPRPAL_LO,x
  sta p0
  lda SPRPAL_BK,x
  sta p0+2
  lda SPRPAL_N,x
  sta tq2
  ldy #0
@c: lda [p0],y
  sta tq1
  and #$1F
  tax
  lda dm_r,x
  and #$FF
  sta t0
  lda tq1
  lsr
  lsr
  lsr
  lsr
  lsr
  and #$1F
  tax
  lda dm_g,x
  and #$FF
  asl
  asl
  asl
  asl
  asl
  ora t0
  sta t0
  lda tq1
  xba
  lsr
  lsr
  and #$1F
  tax
  lda dm_b,x
  and #$FF
  xba
  asl
  asl
  ora t0
  ldx tq3
  sta f:tl_spal,x
  inx
  inx
  stx tq3
  iny
  iny
  dec tq2
  bne @c
  plx
  inx
  cpx dm_end
  bne @s
  lda tl_dimh
  beq :+
  rts
: lda #^tl_spal
  sta t7
  lda #128
  ldx #.loword(tl_spal)
  ldy #128
  jsl CgPush
  rts

; DimTab: A = '1''s level in this channel, X = the table; tq0 = a: v(c) = (c (16 - a) + k a) / 16, c = 0..31
DimTab:
  .a16
  .i16
  stx t1
  sta t2
  ; k × a
  stz t3
  ldy tq0
  beq :++
: lda t3
  clc
  adc t2
  sta t3
  dey
  bne :-
: lda #16
  sec
  sbc tq0
  sta t2                     ; 16 - a
  ldy #0
@l: lda t3
  lsr
  lsr
  lsr
  lsr
  A8
  sta (t1),y
  A16
  lda t3
  clc
  adc t2
  sta t3
  iny
  cpy #32
  bne @l
  rts

; the sign: frame t - 30 (its bulbs' colours, its uploads, its cells)
TlSign:
  .a16
  .i16
  lda tl_t
  sec
  sbc #TL_F0
  cmp f:TLH+4
  bcc :+
  rts
: ldx #3
  cmp #0
  bne :+
  ldx #1                     ; (frame 0's cells went in at t 20)
: stx tl_sm
; TlSignF: A = a frame of the sign; tl_sm: 1 its colours and uploads, 2 its cells
TlSignF:
  .a16
  .i16
  sta tq0
  asl
  tax
  jsr SgF
  ; the bulbs' classes → palette 6's first entries
  lda f:TLH+6
  beq @up
  asl
  sta tq1
  ldy #0
: lda [p0],y
  sta tl_p6,y
  iny
  iny
  cpy tq1
  bne :-
  lda tl_sm
  and #1
  beq @up
  stz t7
  lda #97
  ldx #.loword(tl_p6)
  ldy tq1
  jsl CgPush
@up: ldy tq1
  lda f:TLH+6
  bne :+
  ldy #0
: lda [p0],y
  and #$FF
  sta tq1
  iny
  lda tq1
  beq @ch
  lda tq0                    ; (frame 0's went in as jobs)
  bne @u
  lda tq1
  sta t0
  asl
  adc t0
  sta t0
  tya
  clc
  adc t0
  tay
  bra @ch
@u: lda [p0],y
  and #$FF
  asl
  tax
  lda f:TLH+464,x
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  sta tq2
  iny
  lda [p0],y
  iny
  iny
  asl
  asl
  asl
  asl
  asl
  jsr SgT
  tax
  jsr SgTB
  sta t7
  lda #$80
  sta t6
  lda tq2
  phy
  ldy #32
  jsl VqPush
  ply
  dec tq1
  bne @u
@ch: lda tl_sm
  and #2
  bne :+
  rts
: lda [p0],y
  and #$FF
  beq @d
  sta tq1
  iny
@c: lda [p0],y               ; cell
  and #$FF
  sta tq2
  iny
  lda [p0],y                 ; value: (slot + 1) << 1 | palette 7
  iny
  iny
  sta tq3
  beq @blank
  lsr
  dec a
  asl
  tax
  lda f:TLH+464,x
  sta t0
  lda tq3
  and #1
  beq :+
  lda #OV_P7
  bra :++
: lda #OV_P6
: clc
  adc t0
  bra @put
@blank: lda #0
  phy
  jsr BaseEnt
  ply
@put: ldx tq2
  jsr MapPut
  dec tq1
  bne @c
@d: rts

; BaseEnt: A = a ticket tile id → its map entry (palette 7)
BaseEnt:
  .a16
  .i16
  asl
  tax
  lda f:TLH+248,x
  clc
  adc #OV_P7
  rts

; MapPut: A = entry, X = cell (row × 32 + column). Keeps Y. Nothing in a dry run
MapPut:
  .a16
  .i16
  pha
  lda tl_dry
  bne @dry
  txa
  asl
  tax
  pla
  sta f:ov_map,x
  txa
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  tax
  A8
  lda #1
  sta tl_drow,x
  A16
  rts
@dry: pla
  rts

DirtyAll:
  .a16
  .i16
  ldx #0
  A8
  lda #1
: sta tl_drow,x
  inx
  cpx #OV_ROWS
  bne :-
  A16
  rts

; the overlay's changed rows → VRAM (runs of rows in one upload)
TlFlush:
  .a16
  .i16
  ldx #0
@r: cpx #OV_ROWS
  bcs @d
  lda tl_drow,x
  and #$FF
  bne :+
  inx
  bra @r
: stx tq0
@e: A8
  stz tl_drow,x
  A16
  inx
  cpx #OV_ROWS
  bcs :+
  lda tl_drow,x
  and #$FF
  bne @e
: stx tq1
  phx
  lda #^ov_map
  sta t7
  lda #$80
  sta t6
  lda tq1
  sec
  sbc tq0
  xba
  lsr
  lsr                         ; × 64
  tay
  lda tq0
  xba
  lsr
  lsr
  clc
  adc #.loword(ov_map)
  tax
  lda tq0
  asl
  asl
  asl
  asl
  asl
  clc
  adc #VR_OV
  jsl VqPush
  plx
  bra @r
@d: rts

; ---- uploads spread over frames (32-byte tiles; neighbours in VRAM and ROM go as one) ----
; JobAdd: A = VRAM word address, X = source, Y = its bank
JobAdd:
  .a16
  .i16
  jsr JobFree
  bcs :+
  jmp JobDefer
: pha
  phx
  lda tl_jt
  asl
  tax
  pla
  sta f:tj_src,x
  tya
  sta f:tj_bk,x
  pla
  sta f:tj_va,x
  lda tl_jt
  inc a
  and #TL_NJ-1
  sta tl_jt
  rts

; JobFree: A = VRAM address → carry set if its area is free now (B: the ghosts' tiles from t 16; C: the pops' font
; from t 56). Keeps A, X, Y
JobFree:
  .a16
  .i16
  cmp #VR_OBJ+128*16
  bcc @y
  cmp #VR_OBJ+288*16
  bcs :+
  pha
  lda tl_t
  cmp #16
  pla
  rts
: cmp #VR_OBJ+320*16
  bcc @y
  cmp #VR_OBJ+358*16
  bcs @y
  pha
  lda tl_t
  cmp #56
  pla
  rts
@y: sec
  rts
; JobDefer: a job kept back till its area is free (JobLate)
JobDefer:
  .a16
  .i16
  phx
  ldx tl_dn
  cpx #TL_ND*2
  bcs @x
  sta f:td_va,x
  pla
  sta f:td_src,x
  tya
  sta f:td_bk,x
  inx
  inx
  stx tl_dn
  rts
@x: plx
  rts
; JobLate: the kept-back jobs whose area is free now, into the queue (in order)
JobLate:
  .a16
  .i16
  ldx #0
  stz tq0
@l: cpx tl_dn
  bcs @d
  lda f:td_va,x
  jsr JobFree
  bcc @k
  phx
  pha
  lda f:td_bk,x
  tay
  lda f:td_src,x
  tax
  pla
  jsr JobAdd
  plx
  bra @n
@k: phx                       ; still kept: to the front
  pha
  lda f:td_src,x
  pha
  lda f:td_bk,x
  ldx tq0
  sta f:td_bk,x
  pla
  sta f:td_src,x
  pla
  sta f:td_va,x
  inx
  inx
  stx tq0
  plx
@n: inx
  inx
  bra @l
@d: lda tq0
  sta tl_dn
  rts

JobPump:
  .a16
  .i16
  lda jp_lim
  sta jp_k
@n: lda tl_jh
  cmp tl_jt
  bne :+
  jmp @fl
: asl
  tax
  lda jp_open
  beq @new
  lda f:tj_va,x
  cmp jp_ve
  bne @push
  lda f:tj_src,x
  cmp jp_se
  bne @push
  lda f:tj_bk,x
  cmp jp_bk
  bne @push
  lda jp_len
  clc
  adc #32
  sta jp_len
  lda jp_ve
  clc
  adc #16
  sta jp_ve
  lda jp_se
  clc
  adc #32
  sta jp_se
  bra @adv
@push: jsr JpPush
  lda tl_jh
  asl
  tax
@new: lda f:tj_va,x
  sta jp_va
  clc
  adc #16
  sta jp_ve
  lda f:tj_src,x
  sta jp_src
  clc
  adc #32
  sta jp_se
  lda f:tj_bk,x
  sta jp_bk
  lda #32
  sta jp_len
  lda #1
  sta jp_open
@adv: lda tl_jh
  inc a
  and #TL_NJ-1
  sta tl_jh
  dec jp_k
  beq @fl
  jmp @n
@fl: lda jp_open
  beq :+
  jsr JpPush
: lda #16
  sta jp_lim
  rts
JpPush:
  .a16
  .i16
  lda jp_bk
  sta t7
  lda #$80
  sta t6
  lda jp_va
  ldx jp_src
  ldy jp_len
  jsl VqPush
  stz jp_open
  rts

; ---- the ticket's text: glyph tiles on whole cells ----
; GlyEnt: A = character index, tx_col, tx_pal → A = its map entry (its tile taken and queued the first time)
GlyEnt:
  .a16
  .i16
  sta ge_ci
  lda tx_col
  xba
  lsr
  lsr                        ; × 64
  clc
  adc ge_ci
  asl
  tax
  lda f:tl_gmap,x
  bne @have
  lda tl_gn
  cmp f:TLH+18
  bcc :+
  lda #0                     ; (no room: blank)
  jmp BaseEnt
: phx
  asl
  tax
  lda f:TLH+784,x
  plx
  sta f:tl_gmap,x
  inc tl_gn
  pha
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  sta ge_va
  lda tx_col
  asl
  tax
  lda tl_cb,x
  clc
  adc ge_ci
  asl
  asl
  asl
  asl
  asl
  clc
  adc #.loword(TL_GLY)
  tax
  lda ge_va
  phy
  ldy #^TL_GLY
  jsr JobAdd
  ply
  pla
@have: clc
  adc tx_pal
  rts

; TxtPut: p1 = the string (bank $80), tx_cell = its first cell, tx_col, tx_pal. Spaces leave the paper
TxtPut:
  .a16
  .i16
  ldy #0
@c: sty tx_i
  lda [p1],y
  and #$FF
  beq @d
  tax
  lda f:TLH+1584,x
  and #$FF
  beq @nx
  jsr GlyEnt
  ldx tx_cell
  jsr MapPut
@nx: inc tx_cell
  ldy tx_i
  iny
  bra @c
@d: rts
; TxtPutR: the same, its last character on cell A
TxtPutR:
  .a16
  .i16
  sta tx_cell
  ldy #0
: lda [p1],y
  and #$FF
  beq :+
  iny
  bra :-
: tya
  dec a
  eor #$FFFF
  sec
  adc tx_cell
  sta tx_cell
  bra TxtPut
; SPtr: p1 = A (an address in bank $80: ROM or low RAM)
SPtr:
  .a16
  sta p1
  lda #$80
  sta p1+2
  rts

; TlNum: A (0-65535) → tl_s from Y on (Y after it; the string ends there)
TlNum:
  .a16
  .i16
  stz tn_k
@d: phy
  ldx #10
  jsr DivU8
  ply
  pha
  txa
  clc
  adc #'0'
  ldx tn_k
  A8
  sta tn_buf,x
  A16
  inc tn_k
  pla
  bne @d
  ldx tn_k
@c: dex
  A8
  lda tn_buf,x
  sta tl_s,y
  A16
  iny
  cpx #0
  bne @c
SEnd:
  A8
  lda #0
  sta tl_s,y
  A16
  rts
; SChr: A = a character at Y
SChr:
  .a16
  A8
  sta tl_s,y
  A16
  iny
  bra SEnd
; SStr: X = a string in bank $80 → at Y
SStr:
  .a16
  .i16
: lda a:0,x
  and #$FF
  beq SEnd
  A8
  sta tl_s,y
  A16
  inx
  iny
  bra :-
; TlClock: A = seconds → m:ss at Y
TlClock:
  .a16
  .i16
  phy
  ldx #60
  jsr DivU8
  ply
  stx ck_s
  jsr TlNum
  lda #':'
  jsr SChr
  lda ck_s
  phy
  ldx #10
  jsr DivU8
  ply
  stx ck_s
  clc
  adc #'0'
  jsr SChr
  lda ck_s
  clc
  adc #'0'
  jmp SChr

; the header: the stage's name, TIME, PAR
TlHead:
  .a16
  .i16
  ldy #57
  lda [hdr],y
  sta p0
  iny
  lda [hdr],y
  sta p0+1
  ldy #0
@nm: lda [p0],y
  and #$FF
  beq @ne
  A8
  sta tl_s,y
  A16
  iny
  cpy #30
  bcc @nm
@ne: jsr SEnd
  lda #.loword(tl_s)
  jsr SPtr
  lda #TC_R
  sta tx_col
  lda #OV_P7
  sta tx_pal
  lda f:TLH+36
  clc
  adc #8*32
  sta tx_cell
  jsr TxtPut
  lda stage                  ; (the bonus stage: no TIME line, game.js drawClear tm)
  cmp #16
  bcc :+
  rts
: ldy #0
  ldx #.loword(L_TIME)
  jsr SStr
  lda t_sec
  jsr TlClock
  lda #TC_F
  sta tx_col
  lda f:TLH+36
  clc
  adc #10*32
  sta tx_cell
  jsr TxtPut
  ldy #0
  ldx #.loword(L_PAR)
  jsr SStr
  lda st_par
  jsr TlClock
  lda f:TLH+38
  clc
  adc #10*32
  jmp TxtPutR

; TlLabel: row A's label, palette tx_pal (6: not added yet, grey; 7: added)
TlLabel:
  .a16
  .i16
  sta tq0
  asl
  tax
  lda tl_rk,x
  sta tq1
  asl
  tax
  lda TL_LBL,x
  jsr SPtr
  lda #TC_LBL
  ldx tq1
  cpx #RK_GB
  beq :+
  cpx #RK_AT
  bne :++
: lda #TC_BON
: sta tx_col
  jsr RowCell
  clc
  adc f:TLH+36
  sta tx_cell
  jmp TxtPut
; RowCell: tq0 = a row → A = its first cell (row 12 + 2i)
RowCell:
  .a16
  lda tq0
  asl
  clc
  adc #12
  xba
  lsr
  lsr
  lsr
  rts

; TlDone: row A as added: its label inked, its hole punched, its count and its points
TlDone:
  .a16
  .i16
  pha
  ldx #OV_P7
  stx tx_pal
  jsr TlLabel
  pla
  sta tq0
  jsr RowCell
  sta tq3                    ; the row's first cell
  lda f:TLH+25
  and #$FF
  clc
  adc tq3
  pha
  lda f:TLH+26
  jsr BaseEnt
  plx
  jsr MapPut
  lda tq0
  asl
  tax
  lda tl_rk,x
  sta tq1
  ; the middle column
  ldy #0
  lda tq1
  cmp #RK_NM
  beq :+
  cmp #RK_PF
  bne :++
: jmp @val
: cmp #RK_GB
  bne @at
  stz tq2                    ; the five stars
@st: lda #TC_N
  ldx tq2
  cpx tl_tiers
  bcc :+
  lda #TC_E
: sta tx_col
  lda #$7F
  sta tl_s
  stz tl_s+1
  lda #.loword(tl_s)
  jsr SPtr
  lda tq3
  clc
  adc f:TLH+36
  adc #12
  adc tq2
  sta tx_cell
  jsr TxtPut
  inc tq2
  lda tq2
  cmp #5
  bcc @st
  bra @val
@at: cmp #RK_AT
  bne @x
  lda tickets
  jsr TlNum
  lda #'/'
  jsr SChr
  phy
  ldy #62
  lda [hdr],y
  ply
  jsr TlNum
  bra @xp
@x: lda tq0
  asl
  tax
  lda tl_r1,x
  jsr TlNum
  lda #' '
  jsr SChr
  lda #'X'
  jsr SChr
  lda #' '
  jsr SChr
  lda tq0
  asl
  tax
  lda tl_r2,x
  jsr TlNum
@xp: lda #.loword(tl_s)
  jsr SPtr
  lda #TC_F
  sta tx_col
  jsr XTight
  lda tq3
  clc
  adc f:TLH+38
  sec
  sbc #6
  jsr TxtPutR
@val: ; the points
  ldy #0
  lda #TC_Q
  sta tx_col
  lda tq1
  cmp #RK_TO
  bne :+
  lda #TC_A
  sta tx_col
  lda #'-'
  jsr SChr
: lda tq0
  asl
  tax
  lda tl_rv,x
  jsr TlNum
  lda #.loword(tl_s)
  jsr SPtr
  lda tq3
  clc
  adc f:TLH+38
  jmp TxtPutR

; XTight: the middle column (tl_s, right end at rx - 6) would touch the label: "a x b" → "axb"
XTight:
  .a16
  .i16
  ldy #0
: lda tl_s,y
  and #$FF
  beq :+
  iny
  bra :-
: sty t0                     ; its length
  lda tq0
  asl
  tax
  lda tl_rk,x
  asl
  tax
  lda TL_LBL,x
  tax
  ldy #0
: lda a:0,x
  and #$FF
  beq :+
  inx
  iny
  bra :-
: tya                        ; label + 1 + column ≤ the cells from lx to rx - 6
  clc
  adc t0
  inc a
  sta t1
  lda f:TLH+38
  sec
  sbc #6-1
  sec
  sbc f:TLH+36
  cmp t1
  bcs @d
  ldx #0                     ; take out the spaces
  ldy #0
: lda tl_s,x
  and #$FF
  beq :++
  cmp #' '
  beq :+
  A8
  sta tl_s,y
  A16
  iny
: inx
  bra :--
: tyx
  A8
  stz tl_s,x
  A16
@d: rts

; A  NEXT RIDE on (tl_nr) or off (the footer's paper back)
TlNext:
  .a16
  .i16
  lda tl_nr
  beq @off
  lda #.loword(L_NX)
  jsr SPtr
  lda #TC_F
  sta tx_col
  lda #OV_P7
  sta tx_pal
  lda f:TLH+36
  clc
  adc #27*32
  sta tx_cell
  jmp TxtPut
@off: lda f:TLH+36
  sta tq0
  lda #12
  sta tq1
: lda tq0
  clc
  adc #1488+32
  tax
  lda f:TLH,x
  and #$FF
  jsr BaseEnt
  pha
  lda tq0
  clc
  adc #27*32
  tax
  pla
  jsr MapPut
  inc tq0
  dec tq1
  bne :-
  rts

; the ticket's preparation, one step a frame (they are heavy: the overlay is hidden till t 30 / 61): first every text
; it will show as if added (a dry run: the glyphs' slots taken and their uploads queued), then the overlay's map: the
; paper bands, No., a row at a time (its band, its open hole, its label in grey), the header's texts
TlWork:
  .a16
  .i16
  lda tl_wk
  cmp #$FF
  bne :+
  rts
: inc tl_wk
  ldx #OV_P7
  stx tx_pal
  cmp #0
  bne @w1
  inc tl_dry                 ; 0: the header
  jsr TlHead
  stz tl_dry
  rts
@w1: dec a                   ; 1 .. n: row k - 1
  cmp tl_n
  bcs @w2
  inc tl_dry
  jsr TlDone
  stz tl_dry
  rts
@w2: sec
  sbc tl_n
  bne @w3
  inc tl_dry                 ; n + 1: A  NEXT RIDE
  lda #1
  sta tl_nr
  jsr TlNext
  stz tl_nr
  stz tl_dry
  rts
@w3: dec a
  bne @w4
  lda #1040                  ; n + 2: the header's rows 6-8
  ldx #6*32
  ldy #3*32
  jmp BandFill
@w4: dec a
  bne @w5
  lda #1040+96               ; n + 3: rows 9-11
  ldx #9*32
  ldy #3*32
  jmp BandFill
@w5: dec a
  bne @w6
  lda #1488                  ; n + 4: the footer (rows 26-28) and No.N
  ldx #26*32
  ldy #96
  jsr BandFill
  jsr NoPtr
  lda #26*32
  sta pt_base
  lda #.loword(TLH+440)
  sta pt_slots
  ldy #0
  jmp TlPatch
@w6: dec a                   ; n + 5 .. 2n + 4: row
  cmp tl_n
  bcs @w7
  sta tq0
  cmp #3
  bcc :+
  lda #3
: xba
  lsr
  lsr                        ; × 64
  clc
  adc #1232
  pha
  jsr RowCell
  tax
  pla
  ldy #64
  jsr BandFill
  jsr RowCell
  sta tq3
  lda f:TLH+25
  and #$FF
  clc
  adc tq3
  pha
  lda f:TLH+28
  jsr BaseEnt
  plx
  jsr MapPut
  lda #OV_P6
  sta tx_pal
  lda tq0
  jmp TlLabel
@w7: lda #$FF                ; 2n + 5: the header's texts (then done)
  sta tl_wk
  jmp TlHead

; BandFill: A = TLH offset of a band's ids, X = first cell, Y = cells
BandFill:
  .a16
  .i16
  sta bf_s
  stx bf_d
  sty bf_n
  txa                        ; its rows to upload
  lsr
  lsr
  lsr
  lsr
  lsr
  tax
  tya
  lsr
  lsr
  lsr
  lsr
  lsr
  tay
  A8
  lda #1
: sta tl_drow,x
  inx
  dey
  bne :-
  A16
@l: ldx bf_s
  lda f:TLH,x
  and #$FF
  jsr BaseEnt
  pha
  lda bf_d
  asl
  tax
  pla
  sta f:ov_map,x
  inc bf_s
  inc bf_d
  dec bf_n
  bne @l
  rts

; TlPatch: p0 / Y at a patch (n, n × (cell, ref)): its cells from pt_base; ref = a ticket tile id, or $8000 + a tile of
; its own (in the slots at pt_slots). Y after its cells
TlPatch:
  .a16
  .i16
  lda [p0],y
  and #$FF
  iny
  sta pt_n
  beq @d
@c: lda [p0],y
  and #$FF
  clc
  adc pt_base
  sta pt_cell
  iny
  lda [p0],y
  iny
  iny
  bit #$8000
  beq @b
  and #$7FFF
  asl
  clc
  adc pt_slots
  sec
  sbc #.loword(TLH)
  tax
  lda f:TLH,x
  clc
  adc #OV_P7
  bra @p
@b: phy
  jsr BaseEnt
  ply
@p: ldx pt_cell
  jsr MapPut
  dec pt_n
  bne @c
@d: rts

; a row is added: its points (BCD) to the score, the row inked
TlAdd:
  .a16
  .i16
  lda tl_i
  asl
  tax
  lda tl_rk,x
  sta tq1
  lda tl_rv,x
  jsr TlBcd
  lda tq1
  cmp #RK_TO
  beq @sub
  sed
  clc
  lda score
  adc t4
  sta score
  lda score+2
  adc t5
  sta score+2
  cld
  jsr LifeCheck
  bra @ink
@sub: sed
  sec
  lda score
  sbc t4
  sta score
  lda score+2
  sbc t5
  sta score+2
  cld
  bcs @ink
  stz score
  stz score+2
@ink: lda tl_i
  jsr TlDone
  inc tl_i
  rts

; TlBcd: A (binary) → t4 (the low four BCD digits), t5 (the fifth)
TlBcd:
  .a16
  .i16
  stz t4
  stz tq2
  ldy #4
@d: phy
  ldx #10
  jsr DivU8
  ply
  sta t5
  txa
  ldx tq2
  beq @s
: asl
  asl
  asl
  asl
  dex
  bne :-
@s: ora t4
  sta t4
  inc tq2
  lda t5
  dey
  bne @d
  rts                        ; (t5: the fifth digit)

; the stamp's slam: its tiles into the stamp's slots (from tEnd - 4)
TlSlamUp:
  .a16
  .i16
  lda tl_stamp               ; the slam's pieces (11 NO MISS, 12 PERFECT!): the highest tile they use
  clc
  adc #10
  asl
  tax
  lda f:TL_PCS,x
  tax
  lda f:TL_PCS,x
  and #$FF
  sta tq1
  stz tq2
  inx
: lda f:TL_PCS+2,x
  and #$FF
  sec
  sbc #64
  cmp tq2
  bcc :+
  sta tq2
: inx
  inx
  inx
  inx
  dec tq1
  bne :--
  inc tq2
  stz tq0
@t: lda tq0
  asl
  tax
  lda f:TLH+688,x
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  pha
  lda tq0
  asl
  asl
  asl
  asl
  asl
  clc
  ldy tl_stamp
  cpy #2
  bcs :+
  adc #.loword(TL_SLAMT)
  tax
  pla
  ldy #^TL_SLAMT
  bra :++
: clc
  adc #.loword(TL_SLAMT2)
  tax
  pla
  ldy #^TL_SLAMT2
: jsr JobAdd
  inc tq0
  lda tq0
  cmp tq2
  bcc @t
  rts

; the stamp at rest (tEnd + 6): its cells over the last row and the footer, its tiles now
TlStampRest:
  .a16
  .i16
  lda tl_stamp               ; (its record: 1 NO MISS, 2 PERFECT!)
  dec a
  asl
  tax
  lda f:TL_STAMP,x
  clc
  adc #.loword(TL_STAMP)
  sta p0
  lda #^TL_STAMP
  sta p0+2
  lda #.loword(TLH+688)
  sta pt_slots
  lda tl_n
  dec a
  sta tq0
  jsr RowCell
  sta pt_base
  ldy #0
  jsr TlPatch
  iny                        ; (its tile count: 0)
  lda #26*32
  sta pt_base
  jsr TlPatch
  jsr PatchTiles
  lda #64
  sta jp_lim
  rts

; TlAfter: A = a frame of the tally → A = 1 (not zero) from that frame on, while it shows
TlAfter:
  .a16
  ldx tl_on
  beq @n
  cmp tl_t
  beq @y
  bcs @n
@y: lda #1
  rts
@n: lda #0
  rts

; ======================================================================================================================
; the sprites (after CardDraw: in front of all)
TallyDraw:
  AI16
  lda tl_on
  bne :+
  rtl
: lda tl_t
  cmp #TL_F0
  bcs :+
  jmp @end
: ldx tl_tab
  ; the conductor (t > 80): floats down to the next row, punches the one just added
  lda tl_t
  cmp #81
  bcs :+
  jmp @tk
: stz tq2                    ; punch
  lda tl_i
  beq @np
  lda tl_t
  cmp #115
  bcc @np
  ldx #24
  jsr DivU8
  cpx #4
  bcs @np
  stx tq0
  lda tl_tend
  sec
  sbc #10                    ; 90 + 24n
  sta tq1
  lda tl_t
  sec
  sbc tq0
  cmp tq1
  beq :+
  bcs @np
: lda #2
  sta tq2
@np: lda tq2
  beq :+
  lda tl_i
  dec a
  bra :++
: lda tl_i
  cmp tl_n
  bcc :+
  lda tl_n
  dec a
: sta tq1                    ; the row
  asl
  asl
  sta t0
  asl
  adc t0                     ; 12 row
  clc
  adc tl_ty
  adc #38
  adc tq2
  ldx tl_tab
  sta tq3
  lda f:TL_TAB+6,x
  and #$FF
  eor #$FFFF
  sec
  adc tq3
  sta tq3                    ; gy
  lda f:TL_TAB+5,x
  and #$FF
  eor #$FFFF
  sec
  adc #36
  sta tq0                    ; gx
  ; the cap (its own bob), the punch, then the ghost under them
  sta pc_x
  lda f:TL_TAB+8,x
  jsr Sx8
  clc
  adc tq3
  sta pc_y
  lda #8
  jsr TlPic
  lda tq0
  sta pc_x
  lda tq3
  sta pc_y
  lda #9
  ldx tq2
  beq :+
  lda #10
: jsr TlPic
  lda tq0
  sec
  sbc #8
  sta pc_x
  ldx tl_tab
  lda f:TL_TAB+7,x
  jsr Sx8
  clc
  adc tq3
  sec
  sbc #8
  sta pc_y
  lda tl_t
  clc
  adc #15
  lsr
  lsr
  lsr
  lsr
  and #1
  jsr TlPic
@tk: ; the stamp's slam (tEnd + 1 .. + 5)
  lda tl_stamp
  beq @rg
  lda tl_i
  cmp tl_n
  bcc @rg
  lda tl_t
  sec
  sbc tl_tend
  beq @rg
  bmi @rg
  cmp #6
  bcs @rg
  lda #194
  sta pc_x
  lda tl_ty
  clc
  adc tl_th
  sec
  sbc #11
  sta pc_y
  lda tl_stamp
  clc
  adc #10
  jsr TlPic
@rg: ; the torn rings of the holes just punched
  stz tq0
@ri: lda tq0
  cmp tl_i
  bcs @sg
  asl
  asl
  asl
  sta t0
  asl
  adc t0                     ; 24 i
  clc
  adc #114
  eor #$FFFF
  sec
  adc tl_t                   ; ago
  bmi @rn
  cmp #6
  bcs @rn
  lsr
  clc
  adc #5
  pha
  lda #50
  sta pc_x
  lda tq0
  asl
  asl
  sta t0
  asl
  adc t0
  clc
  adc tl_ty
  adc #38
  sta pc_y
  pla
  jsr TlPic
@rn: inc tq0
  bra @ri
@sg: ; the sign's sparks (t > 52) and sheet ghost (t > 46)
  lda tl_t
  cmp #53
  bcc @sh
  ldx tl_tab
  lda f:TL_TAB+9,x
  and #$FF
  beq @sh
  sta tq1
  lda f:TL_TAB+10,x
  tax
@sp: lda f:TL_TAB,x
  and #$FF
  clc
  adc #25
  sta pc_x
  lda f:TL_TAB+1,x
  jsr Sx8
  clc
  adc tl_sy
  sta pc_y
  lda f:TL_TAB+2,x
  and #$FF
  cmp #2
  beq :+
  lda #1
: inc a                      ; spark1 = 2, spark2 = 3
  phx
  jsr TlPic
  plx
  inx
  inx
  inx
  dec tq1
  bne @sp
@sh: lda tl_t
  cmp #47
  bcc @ch
  ldx tl_tab
  lda f:TL_TAB+2,x
  jsr Sx8
  clc
  adc #25
  sta pc_x
  lda f:TL_TAB+3,x
  jsr Sx8
  clc
  adc tl_sy
  sta pc_y
  lda f:TL_TAB+4,x
  and #1
  jsr TlPic
@ch: ; the chains: links every 4 lines up from the sign's top (two a picture)
  lda #43
  jsr Chain
  lda #212
  jsr Chain
@end: lda oam_n
  sta tl_o0
  rtl

Chain:
  .a16
  .i16
  sta pc_x
  lda tl_sy
  sec
  sbc #6
@l: sta tq0
  bmi @d
  beq @d
  sta pc_y
  lda #4
  jsr TlPic
  lda tq0
  sec
  sbc #8
  bra @l
@d: rts

; Sx8: A's low byte, sign-extended
Sx8:
  .a16
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: rts

; TlPic: A = picture (TL_PCS), pc_x / pc_y = its origin: its 8×8 pieces straight into OAM (rows above line 9 are
; left out: the HUD). A piece's tile byte → tl_tw (its slot and attributes)
TlPic:
  .a16
  .i16
  asl
  tax
  lda f:TL_PCS,x
  tax
  lda f:TL_PCS,x
  and #$FF
  beq @d
  sta pc_n
  inx
  lda oam_n
  asl
  asl
  tay
@p: lda f:TL_PCS+1,x
  and #$FF
  eor #$80
  sec
  sbc #$80
  clc
  adc pc_y
  cmp #224
  bcs @sk
  cmp #9
  bcc @sk
  xba
  sta t1
  lda f:TL_PCS,x
  and #$FF
  eor #$80
  sec
  sbc #$80
  clc
  adc pc_x
  sta t0
  clc
  adc #8
  cmp #264
  bcs @sk
  cpy #128*4
  bcs @d
  lda t0
  and #$FF
  ora t1
  sta oam,y
  phx
  lda f:TL_PCS+2,x
  and #$7F
  asl
  tax
  lda tl_tw,x
  sta oam+2,y
  plx
  lda t0
  bpl :+
  jsr XHigh
: iny
  iny
  iny
  iny
  inc oam_n
@sk: inx
  inx
  inx
  inx
  dec pc_n
  bne @p
@d: rts
; XHigh: the sprite at OAM offset Y is left of the screen (x bit 8)
XHigh:
  .a16
  .i16
  phx
  tya
  lsr
  lsr
  and #3
  asl
  tax
  lda XHB,x
  sta t2
  tya
  lsr
  lsr
  lsr
  lsr
  tax
  A8
  lda oam+512,x
  ora t2
  sta oam+512,x
  A16
  plx
  rts
XHB: .word 1, 4, 16, 64

; the game's sprites under the overlay (priority 3 → 2)
TallyPrio:
  AI16
  lda tl_on
  beq @r
  lda tl_t
  cmp #24
  bcc @r
  lda tl_o0
  asl
  asl
  tax
  lda oam_n
  asl
  asl
  sta t0
@l: cpx t0
  bcs @r
  lda oam+2,x
  and #$3000
  cmp #$3000
  bne :+
  lda oam+2,x
  eor #$1000
  sta oam+2,x
: inx
  inx
  inx
  inx
  bra @l
@r: rtl

; ======================================================================================================================
; HDMA (after CardHdma): runs of lines (the HUD, the world with or without its sprites dimmed, the overlay) → the tally's
; own tables for channels 0 (BG2's map and tiles), 6 (BG2's scroll), 5 (the colour math) and 2 (palette 7's swapped
; colour on the sign, the bottom HUD's colours). Two buffers: one is built only when what it shows has changed
TB_SC = 0
TB_COL = $100
TB_WIN = $200
TB_CG = $300
TallyHdma:
  AI16
  lda tl_on
  bne :+
  rtl
: lda tl_t
  cmp #24
  bcs :+
  rtl
: lda #2
  sta hd6_want
  lda hdma_on
  ora #1
  sta hdma_on
  ; what the tables depend on
  lda tl_sy
  sta tl_key
  lda tl_ty
  sta tl_key+2
  lda tl_lv
  ldx tl_t
  cpx #TL_F0
  bcc :+
  ora #$100
: cpx #61
  bcc :+
  ora #$200
: sta tl_key+4
  lda tl_n
  sta tl_key+6
  stz tl_key+8               ; (the mid's scroll is not in the tables: the NMI writes it to tl_mid)
  stz tl_key+10
  lda hud_bot+2
  eor hud_bot+4
  asl
  eor hud_bot+6
  asl
  eor hud_bot+10
  asl
  eor hud_bot+12
  sta tl_key+12
  lda hud_bot+2
  sta tl_key+14
  ldy tl_hn
  tya
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr                        ; (buffer $400 → keys +16)
  tax
  ldy #0
: lda tl_key,y
  cmp tl_keys,x
  bne @build
  inx
  inx
  iny
  iny
  cpy #16
  bne :-
  rtl
@build: lda tl_hn
  eor #$400
  sta tq3
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  tax
  ldy #0
: lda tl_key,y
  sta tl_keys,x
  inx
  inx
  iny
  iny
  cpy #16
  bne :-
  ; the runs
  stz rn_n
  lda #0
  ldx #RN_HUD
  jsr RunAdd
  ldx #RN_ON
  lda tl_t
  cmp #TL_F0
  bcc :+
  ldx #RN_OFF
: lda #16
  jsr RunAdd
  lda tl_t
  cmp #TL_F0
  bcc @tk
  lda tl_sy                  ; the sign: map line 0 at its top
  eor #$FFFF
  tay                        ; -sy - 1
  lda tl_sy
  ldx #RN_OV
  jsr RunAdd
  lda tl_sy
  clc
  adc f:TLH+10
  ldx #RN_OFF
  jsr RunAdd
  lda tl_sy
  clc
  adc f:TLH+10
  adc #4
  ldx #RN_ON
  jsr RunAdd
@tk: lda tl_t
  cmp #61
  bcc @hud
  ; the ticket: header (ticket lines -4..19 at map 52..75, 20..34 at 80..94), the rows (map 96 + 16i), the footer (208)
  lda #56-1
  jsr TkVofs
  lda tl_ty
  sec
  sbc #4
  ldx #RN_OV
  jsr RunAdd
  lda #60-1
  jsr TkVofs
  lda tl_ty
  clc
  adc #20
  ldx #RN_OV
  jsr RunAdd
  stz tq0
@r: lda tq0
  cmp tl_n
  bcs @ft
  asl
  asl
  clc
  adc #61-1
  jsr TkVofs
  lda tq0
  asl
  asl
  sta t0
  asl
  adc t0
  clc
  adc tl_ty
  adc #35
  ldx #RN_OV
  jsr RunAdd
  inc tq0
  bra @r
@ft: lda #209-1
  sec
  sbc tl_foot
  jsr TkVofs
  lda tl_ty
  clc
  adc tl_foot
  dec a
  ldx #RN_OV
  jsr RunAdd
  lda tl_ty
  clc
  adc tl_th
  adc #3
  ldx #RN_ON
  jsr RunAdd
@hud: lda #215
  ldx #RN_HUD
  jsr RunAdd
  ; channel 5's words a kind (CGWSEL ×2 | CGADSUB ×2): none, a grey taken off, or half toward '1'
  lda #$0030                 ; (none: CGWSEL $30)
  sta h5w
  sta h5w+2
  sta h5w+4
  sta h5w+6
  lda tl_lv
  beq @tb
  lda #$80
  ldx tl_lv
  cpx #8
  bcc :+
  lda #$40
: sta t0
  ora #$37
  jsr H5
  sta h5w+2
  lda t0
  ora #$27
  jsr H5
  sta h5w+4
  lda t0
  ora #$25
  jsr H5
  sta h5w+6
@tb: lda tq3                ; channel 6: entries from +0, the overlay runs' scroll from +$80
  clc
  adc #TB_COL
  sta hw6
  adc #$80
  sta h6a
  ; the entries: 5 bytes in each table (the next one's first word covers the last byte's neighbour)
  ldx tq3
  stz tq0
@run: ldy tq0
  iny
  iny
  cpy rn_n
  bcc :+
  lda #225
  bra :++
: lda rn_l,y
: ldy tq0
  sec
  sbc rn_l,y
  sta tq1                    ; lines
@e: lda tq1
  beq @nr
  cmp #128
  bcc :+
  lda #127
: sta tq2
  lda tq1
  sec
  sbc tq2
  sta tq1
  jsr RunEmit
  bra @e
@nr: lda tq0
  inc a
  inc a
  sta tq0
  cmp rn_n
  bcc @run
  lda #0
  sta f:tl_hb+TB_SC,x
  sta f:tl_hb+TB_WIN,x
  ldx hw6
  sta f:tl_hb,x
  ; channel 2's table only depends on sy, the sign's flag and the HUD's colours: the other buffer's may do
  lda tl_hn
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  tax
  lda tl_keys,x
  cmp tl_key
  bne @cg
  lda tl_keys+4,x
  eor tl_key+4
  and #$100
  bne @cg
  lda tl_keys+12,x
  cmp tl_key+12
  bne @cg
  lda tl_keys+14,x
  cmp tl_key+14
  bne @cg
  lda tl_hn
  clc
  adc #.loword(tl_hb)+TB_CG
  tax
  lda tq3
  clc
  adc #.loword(tl_hb)+TB_CG
  tay
  lda #63
  phb
  mvn #^tl_hb, #^tl_hb
  plb
  bra @cgd
@cg: jsr TlCg
@cgd:
  lda tq3
  sta tl_hn
  rtl
; H5: A = CGADSUB → a kind's channel 5 word (CGWSEL 0 low, CGADSUB high)
H5:
  .a16
  xba
  and #$FF00
  rts

; H6: channel 6's indirect entry (tq2 lines, data at A in bank $7E)
H6:
  .a16
  .i16
  phx
  ldx hw6
  pha
  xba
  and #$FF00
  ora tq2
  sta f:tl_hb,x
  pla
  xba
  and #$FF
  sta f:tl_hb+2,x
  inx
  inx
  inx
  stx hw6
  plx
  rts

; TkVofs: A = map line - ticket line - 1 for a part of the ticket → Y (less ty)
TkVofs:
  .a16
  sec
  sbc tl_ty
  tay
  rts

; RunAdd: A = first line, X = kind, Y = VOFS. One starting at or above the last's start takes the last's place
RunAdd:
  .a16
  .i16
  sta ra_l
  stx ra_k
  sty ra_v
  cmp #215
  bmi :+
  cpx #RN_HUD
  bne @r
: ldx rn_n
  beq @new
  lda ra_l
  sec
  sbc rn_l-2,x
  beq @ov
  bpl @new
@ov: lda ra_k
  sta rn_k-2,x
  lda ra_v
  sta rn_v-2,x
  rts
@new: cpx #RN_MAX*2
  bcs @r
  lda ra_l
  sta rn_l,x
  lda ra_k
  sta rn_k,x
  lda ra_v
  sta rn_v,x
  inx
  inx
  stx rn_n
@r: rts

; RunEmit: run tq0, tq2 lines → an entry in each table at X (X after it)
RunEmit:
  .a16
  .i16
  ldy tq0
  lda rn_k,y
  cmp #RN_OV
  beq @ov
  asl
  tay
  lda tq2
  ora #(((VR_MAP2 >> 8) & $FC) | 1) << 8
  sta f:tl_hb+TB_SC,x
  lda #((VR_MAP3 >> 8) & $FC) | 1
  sta f:tl_hb+TB_SC+2,x
  lda #(VR_CHR1 >> 12) | ((VR_CHR2 >> 12) << 4)
  sta f:tl_hb+TB_SC+4,x
  lda #.loword(tl_mid)
  jsr H6
  bra @w
@ov: lda #RN_OV*2
  tay
  lda tq2
  ora #((VR_OV >> 8) & $FC) << 8
  sta f:tl_hb+TB_SC,x
  lda #((VR_MAP3 >> 8) & $FC) | 1
  sta f:tl_hb+TB_SC+2,x
  lda #(VR_CHR1 >> 12) | (($4000 >> 12) << 4)
  sta f:tl_hb+TB_SC+4,x
  phx                        ; its scroll: HOFS 0, VOFS
  phy
  ldx h6a
  lda #0
  sta f:tl_hb,x
  ldy tq0
  lda rn_v,y
  sta f:tl_hb+2,x
  ply
  plx
  lda h6a
  pha
  clc
  adc #4
  sta h6a
  pla
  clc
  adc #.loword(tl_hb)
  jsr H6
@w: lda h5w,y
  xba
  and #$FF00
  ora tq2
  sta f:tl_hb+TB_WIN,x
  lda h5w,y
  sta f:tl_hb+TB_WIN+2,x
  xba
  and #$FF
  sta f:tl_hb+TB_WIN+4,x
  txa
  clc
  adc #5
  tax
  rts

; channel 2 (into buffer tq3): palette 7's swapped colour ('e' on the sign's lines, 'A' after), then the bottom HUD's
; colours (200-204); writes to the unused colour 24 at 0 and 100 keep every gap under 128 lines (the sign is above 100)
TlCg:
  .a16
  .i16
  stz cw_n2
  lda #0
  ldx #24
  ldy #0
  jsr CwAdd
  lda tl_t
  cmp #TL_F0
  bcc @h
  lda f:TLH+20
  and #$FF
  clc
  adc #112
  sta tq1
  lda tl_sy
  cmp #1
  bpl :+
  lda #1
: sta tq0                    ; a = max(1, sy)
  ldx tq1
  lda f:TLH+21
  tay
  lda tq0
  jsr CwAdd
  lda tl_sy
  clc
  adc f:TLH+10
  sec
  sbc tq0
  beq :+
  bpl :++
: lda #1
: clc
  adc tq0                    ; b = max(a + 1, sy + h)
  pha
  ldx tq1
  lda f:TLH+23
  tay
  pla
  jsr CwAdd
@h: lda #100
  ldx #24
  ldy #0
  jsr CwAdd
  ldx #0
: phx
  lda HUDB_CG,x
  and #$FF
  sta tq1
  txa
  asl
  tax
  lda HUDB_SRC,x
  tax
  lda a:0,x
  tay
  lda 1,s
  clc
  adc #200
  ldx tq1
  jsr CwAdd
  plx
  inx
  cpx #5
  bcc :-
  ; → the table: count, index ×2, colour (5 bytes, word stores: the next entry's first word covers the spare byte)
  ldx tq3
  ldy #0
@e: tya
  iny
  iny
  cpy cw_n2
  bcc :+
  lda #1
  bra :++
: lda cw_l2,y
  sec
  sbc cw_l2-2,y
: sta t1
  lda cw_i2-2,y
  xba
  and #$FF00
  ora t1
  sta f:tl_hb+TB_CG,x
  lda cw_i2-2,y
  and #$FF
  sta t1
  lda cw_c2-2,y
  xba
  pha
  and #$FF00
  ora t1
  sta f:tl_hb+TB_CG+2,x
  pla
  and #$FF
  sta f:tl_hb+TB_CG+4,x
  txa
  clc
  adc #5
  tax
  cpy cw_n2
  bcc @e
  lda #0
  sta f:tl_hb+TB_CG,x
  rts
; CwAdd: A = line, X = CGRAM index, Y = colour
CwAdd:
  .a16
  .i16
  phx
  ldx cw_n2
  sta cw_l2,x
  tya
  sta cw_c2,x
  pla
  sta cw_i2,x
  inx
  inx
  stx cw_n2
  rts

.segment "CODE1"
; the STAGE CLEAR / PARADE OVER signs' tiles (tools/tally.js → build/signt.bin: one list for both signs), here in a
; code bank's free room: the kerned letters (game.js CARD_KERN) made them 12 KB, more than the data banks had left
TL_SIGNT: .incbin "signt.bin"
TL_SIGNT2 = TL_SIGNT
.segment "CODE"
