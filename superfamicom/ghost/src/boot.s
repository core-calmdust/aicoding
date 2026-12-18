; GHOST TRAIN (SFC) — the BITBOX boot logo: the maker's logo and sound logo as the ROM starts (bitbox/js/bootlogo.js,
; claude/bitbox-spec.md §1 起動ロゴ; claude/sfc-ghost-spec.md §26). 166 frames, any button skips it after the first 6.
; The dots and the moves are worked out by tools/boot.js (BOOT_*); the tune is song MUS_BBLOGO (bitbox/js/bootsnd.js).
;   the pill        BG1 (whole) and BG2 (its right cap) in mode 1; while it grows, window 1 shows BG1's left part and
;                   window 2 BG2's cap after it; its landing squash is BG1/BG2's VOFS a line (HDMA channels 1 and 3)
;   the cube, the letters, the dot, the dust, the stars   sprites (8×8 / 32×32)
;   the tube warming up, the band of light   colour math (add the fixed colour) inside window 1, a line (channel 5)
;   the flash       the lit palette for 3 frames;  the fade   INIDISP's brightness

BT_T = $7F9100                ; the frame (0-165)
BT_OY = $7F9102               ; the mark's top on the screen (with the landing's jolt)
BT_R = $7F9110                ; the frame's registers, written just after its NMI: TM TMW W12SEL WH0-3 CGWSEL CGADSUB
                              ; WOBJSEL, then the fixed colour r g b
BT_END = 166

.segment "CODE3"

BootLogo:
  AI16
  ldx #$1FFF
  txs
.ifdef STORY_TEST
  jml StoryTitle
.endif
  jsl ScreenOff
  A8
  lda #$01                    ; mode 1
  sta BGMODE
  lda #$78                    ; BG1's map at $7800, BG2's at $7C00 (32×32); their tiles at $0000
  sta BG1SC
  lda #$7C
  sta BG2SC
  stz BG12NBA
  lda #$23                    ; sprites 8×8 / 32×32, tiles at $6000
  sta OBSEL
  stz TS
  A16
  jsl HdmaInit
  A8
  lda #$02                    ; channel 1: BG1VOFS, channel 3: BG2VOFS (twice each)
  sta $4310
  lda #<BG1VOFS
  sta $4311
  lda #$02
  sta $4330
  lda #<BG2VOFS
  sta $4331
  A16
  lda #^BOOT_BGT
  sta t7
  lda #$0000
  ldx #.loword(BOOT_BGT)
  jsl LzVram
  lda #^BOOT_M1
  sta t7
  lda #$7800
  ldx #.loword(BOOT_M1)
  jsl LzVram
  lda #^BOOT_M2
  sta t7
  lda #$7C00
  ldx #.loword(BOOT_M2)
  jsl LzVram
  lda #^BOOT_OBJ
  sta t7
  lda #$6000
  ldx #.loword(BOOT_OBJ)
  jsl LzVram
  lda #^BOOT_PAL
  sta t7
  lda #0
  ldx #.loword(BOOT_PAL)
  ldy #32
  jsl DmaCgram
  lda #128
  ldx #.loword(BOOT_PAL)+32
  ldy #256
  jsl DmaCgram
  stz vq_n
  stz vq_bytes
  stz cg_n
  stz hd6_want
  stz hd6_show
  lda #$3E0                   ; the pill's left end at x 32
  sta sh_bg1h
  stz sh_bg2h
  stz sh_bg1v
  stz sh_bg2v
  lda #0
  sta f:BT_T
  MUS MUS_BBLOGO
  jsl ScreenOn
@f: jsr BtBuild
  jsl WaitFrame
  AI16
  jsr BtRegs
  lda f:BT_T
  cmp #6
  bcc :+
  lda pad_new
  and #PAD_A|PAD_B|PAD_X|PAD_Y|PAD_START
  bne @skip
: lda f:BT_T
  inc a
  sta f:BT_T
  cmp #BT_END
  bcc @f
  bra @end
@skip: jsl SndStop
@end:
  ; the reset's video state back (every register 0, VRAM / CGRAM / OAM clear), then the title
  jsl ScreenOff
  A8
  ldx #0
: lda f:BtZero,x
  beq :+
  sta t0
  stz t0+1
  phx
  ldx t0
  stz $2100,x
  plx
  inx
  bra :-
: stz BG1HOFS
  stz BG1HOFS
  stz BG1VOFS
  stz BG1VOFS
  stz BG2HOFS
  stz BG2HOFS
  stz BG2VOFS
  stz BG2VOFS
  lda #$E0
  sta COLDATA
  stz CGADD
  ldx #512
: stz CGDATA
  dex
  bne :-
  A16
  lda #0
  ldy #0
  jsl VramZero
  jsl HdmaInit
  jsl OamClear
  stz vq_n
  stz vq_bytes
  stz cg_n
  stz sh_bg1h
  stz sh_bg1v
  stz sh_bg2h
  stz sh_bg2v
  jml StoryTitle
; the registers set back to 0 ($21xx)
BtZero: .byte <BGMODE, <BG1SC, <BG2SC, <BG12NBA, <OBSEL, <TM, <TS, <TMW, <TSW, <W12SEL, <W34SEL, <WOBJSEL, <WH0, <WH1
  .byte <WH2, <WH3, <WBGLOG, <WOBJLOG, <CGWSEL, <CGADSUB, 0

; the frame's registers (still in the blank after its NMI)
BtRegs:
  .a16
  .i16
  A8
  lda f:BT_R
  sta TM
  lda f:BT_R+1
  sta TMW
  lda f:BT_R+2
  sta W12SEL
  lda f:BT_R+3
  sta WH0
  lda f:BT_R+4
  sta WH1
  lda f:BT_R+5
  sta WH2
  lda f:BT_R+6
  sta WH3
  lda f:BT_R+7
  sta CGWSEL
  lda f:BT_R+8
  sta CGADSUB
  lda f:BT_R+9
  sta WOBJSEL
  lda f:BT_R+10
  ora #$20
  sta COLDATA
  lda f:BT_R+11
  ora #$40
  sta COLDATA
  lda f:BT_R+12
  ora #$80
  sta COLDATA
  A16
  rts

; ---- BtBuild: frame BT_T's sprites, HDMA tables, scrolls and registers ----
BtBuild:
  .a16
  .i16
  jsl OamClear
  stz hdma_on
  lda #0
  ldx #14
: sta f:BT_R,x
  dex
  dex
  bpl :-
  lda #$10                    ; sprites only (the pill joins at 44)
  sta f:BT_R
  ; the jolt of the landing (t 40-43)
  lda f:BT_T
  sec
  sbc #40
  cmp #4
  bcs :+
  tax
  lda f:BtJolt,x
  and #$FF
  eor #$80
  sec
  sbc #$80
  bra :++
: lda #0
: clc
  adc #BOOT_Y0
  sta f:BT_OY
  ; the fade (t 150 on: four steps darker, 4 frames each)
  lda #$0F
  sta sh_inidisp
  lda f:BT_T
  sec
  sbc #150
  bcc :+
  lsr
  lsr
  inc a
  cmp #4
  bcc *+5
  lda #4
  tax
  lda f:BtFade,x
  and #$FF
  sta sh_inidisp
: ; the flash (t 96-98: the lit palette on BG 0 and OBJ 4), back at 99
  lda f:BT_T
  cmp #96
  bne :+
  lda #^BOOT_PAL
  sta t7
  lda #0
  ldx #.loword(BOOT_PAL)+288
  ldy #32
  jsl CgPush
  lda #192
  ldx #.loword(BOOT_PAL)+288
  ldy #32
  jsl CgPush
  bra :++
: cmp #99
  bne :+
  lda #^BOOT_PAL
  sta t7
  lda #0
  ldx #.loword(BOOT_PAL)
  ldy #32
  jsl CgPush
  lda #192
  ldx #.loword(BOOT_PAL)+160
  ldy #32
  jsl CgPush
: jsr BtWarm
  jsr BtPill
  jsr BtBand
  ; the sprites, the front first
  jsr BtStars
  jsr BtDust
  jsr BtCube
  jsr BtDot
  jsr BtLetters
  rts

BtJolt: .byte 2, <-1, 1, 0
BtFade: .byte 15, 11, 8, 4, 0
BtLift: .byte 3, 5, 5, 3, 1, 0

; ---- the tube warming up (t 0-11): the fixed colour added to the backdrop inside a box (window 1, channel 5) ----
BtWarm:
  .a16
  .i16
  lda f:BT_T
  cmp #12
  bcc :+
  rts
: sta t0
  asl
  asl
  asl
  sec
  sbc t0                      ; × 7
  tax
  jsr BtWinTab
  lda f:BOOT_WARM,x           ; empty lines over the box
  and #$FF
  sta t4
  lda #$00FF
  sta t5
  jsr BtRun
  lda f:BOOT_WARM+1,x         ; the box
  and #$FF
  sta t4
  lda f:BOOT_WARM+2,x
  sta t5
  jsr BtRun
  jsr BtWinEnd
  A8
  lda f:BOOT_WARM+4,x
  sta f:BT_R+10
  lda f:BOOT_WARM+5,x
  sta f:BT_R+11
  lda f:BOOT_WARM+6,x
  sta f:BT_R+12
  lda #$10                    ; the colour math only inside the colour window (window 1), the backdrop's
  sta f:BT_R+7
  lda #$20
  sta f:BT_R+8
  sta f:BT_R+9
  A16
  lda hdma_on
  ora #1 << 5
  sta hdma_on
  rts
; channel 5's table: p1 = hd_win + hd_set, Y = 0
BtWinTab:
  .a16
  lda hd_set
  clc
  adc #.loword(hd_win)
  sta p1
  lda #^hd_win
  sta p1+2
  ldy #0
  rts
; the window shut for the rest of the frame, and the table's end
BtWinEnd:
  .a16
  lda #1
  sta t4
  lda #$00FF
  sta t5
  jsr BtRun
  A8
  lda #0
  sta [p1],y
  A16
  rts
; t4 lines of the value t5 (2 bytes) at [p1],y (entries of up to 127 lines)
BtRun:
  .a16
  .i16
@l: lda t4
  beq @d
  cmp #128
  bcc :+
  lda #127
: pha
  A8
  sta [p1],y
  A16
  iny
  lda t5
  sta [p1],y
  iny
  iny
  lda t4
  sec
  sbc 1,s
  sta t4
  pla
  bra @l
@d: rts

; ---- the pill (t 44 on): grows out of the cube to the right, squashed as it lands (t 44-47) ----
BtPill:
  .a16
  .i16
  lda f:BT_OY                 ; its top: line oy + 1 (both layers' rows 0-55; a BG's line L shows its row L + 1 + VOFS)
  inc a
  inc a
  eor #$FFFF
  inc a
  and #$3FF
  sta sh_bg1v
  sta sh_bg2v
  lda f:BT_T
  sec
  sbc #44
  bcs :+
  rts
: sta t6
  cmp #62-44
  bcs @full
  tax
  lda f:BOOT_PILLW,x
  and #$FF
  cmp #192
  bcs @full
  sec
  sbc #31                     ; left: BG1's part, then the cap (31 dots of BG2 from its dot 1)
  sta t0
  A8
  lda #$13                    ; BG1, BG2 and the sprites; BG1 / BG2 kept inside window 1 / 2
  sta f:BT_R
  lda #$03
  sta f:BT_R+1
  lda #$C3
  sta f:BT_R+2
  lda #32
  sta f:BT_R+3
  clc
  adc t0
  sta f:BT_R+5
  dec a
  sta f:BT_R+4
  lda #255
  sta f:BT_R+6
  A16
  lda #.loword(1-32)
  sec
  sbc t0
  and #$3FF
  sta sh_bg2h
  bra @sq
@full:
  lda #$11
  sta f:BT_R
@sq: lda t6                   ; the squash: a VOFS a line
  cmp #4
  bcc :+
  rts
: ldx #14                     ; (BOOT_TAB: the cube's 7 × 2, then the pill's 4: hh, top, hh rows)
  tay
  beq @fnd
: lda f:BOOT_TAB,x
  and #$FF
  clc
  adc #2
  sta t0
  txa
  clc
  adc t0
  tax
  dey
  bne :-
@fnd:
  lda f:BOOT_TAB,x            ; hh
  and #$FF
  sta t2
  lda f:BOOT_TAB+1,x          ; the top, from the pill's
  and #$FF
  eor #$80
  sec
  sbc #$80
  sec
  adc f:BT_OY                 ; its first line: oy + 1 + top
  sta t3
  inx
  inx
  stx t1                      ; the rows
  lda hd_set
  clc
  adc #.loword(hd_bg3)
  sta p1
  lda #^hd_bg3
  sta p1+2
  ldy #0
  lda t3                      ; the lines over it: rows 64- (empty)
  sta t4
  lda #64
  sta t5
  jsr BtRun
  stz t0
@row: lda t0                  ; each line: the source's row - the line
  cmp t2
  bcs @rd
  A8
  lda #1
  sta [p1],y
  A16
  iny
  lda t1
  clc
  adc t0
  tax
  lda f:BOOT_TAB,x
  and #$FF
  clc
  sbc t3                      ; (- 1: the line's row is L + 1 + VOFS)
  sec
  sbc t0
  and #$3FF
  sta [p1],y
  iny
  iny
  inc t0
  bra @row
@rd: lda #1                   ; then rows the line's own (empty below the pill)
  sta t4
  stz t5
  jsr BtRun
  A8
  lda #0
  sta [p1],y
  A16
  iny
  ; the same table for BG2 (channel 3)
  phb
  tya
  dec a
  pha
  lda hd_set
  clc
  adc #.loword(hd_bg3)
  tax
  lda hd_set
  clc
  adc #.loword(hd_tm)
  tay
  pla
  mvn #^hd_bg3, #^hd_tm
  plb
  lda hdma_on
  ora #(1 << 1) | (1 << 3)
  sta hdma_on
  rts

; ---- the band of light (t 99-121): a slanted stripe 16 dots wide sweeps over the mark, lighting it ----
BtBand:
  .a16
  .i16
  lda f:BT_T
  sec
  sbc #99
  cmp #122-99
  bcc :+
  rts
: sta t0                      ; bx = -30 + 12 (t - 99), from the mark's corner
  asl
  clc
  adc t0
  asl
  asl
  sec
  sbc #.loword(30-BOOT_X0)
  sta t2                      ; the band's left at its top on the screen
  jsr BtWinTab
  lda f:BT_OY
  sec
  sbc #4
  sta t4
  lda #$00FF
  sta t5
  jsr BtRun
  ldx #0
@l: lda f:BOOT_BAND,x
  and #$FF
  eor #$80
  sec
  sbc #$80
  clc
  adc t2
  sta t0                      ; left
  clc
  adc #15
  sta t1                      ; right
  bmi @no
  lda t0
  cmp #256
  bpl @no
  lda t0
  bpl :+
  stz t0
: lda t1
  cmp #256
  bmi :+
  lda #255
  sta t1
: lda t1
  xba
  ora t0
  bra @put
@no: lda #$00FF
@put: sta t5
  lda #1
  sta t4
  jsr BtRun
  inx
  cpx #65
  bne @l
  jsr BtWinEnd
  A8
  lda #$10                    ; add the fixed colour to BG1, BG2 and the sprites (palettes 4-7) inside window 1
  sta f:BT_R+7
  lda #$13
  sta f:BT_R+8
  lda #$20
  sta f:BT_R+9
  lda #4                      ; (the lit palette's step on the mark's dark '1', the white stays)
  sta f:BT_R+10
  lda #5
  sta f:BT_R+11
  lda #10
  sta f:BT_R+12
  A16
  lda hdma_on
  ora #1 << 5
  sta hdma_on
  rts

; ---- sprites ----
; BtPut: a sprite at (t0, t1) (signed), t2 = its tile | palette << 9 | priority; t3 = 0 small (8×8), 2 large (32×32)
BtPut:
  .a16
  .i16
  lda #8
  ldx t3
  beq :+
  lda #32
: sta t5
  lda t1
  clc
  adc t5
  beq @x
  bmi @x
  lda t1
  cmp #224
  bpl @x
  lda t0
  clc
  adc t5
  beq @x
  bmi @x
  lda t0
  cmp #256
  bpl @x
  lda oam_n
  cmp #128
  bcs @x
  asl
  asl
  tax
  lda t1
  xba
  and #$FF00
  sta t5
  lda t0
  and #$FF
  ora t5
  sta oam,x
  lda t2
  sta oam+2,x
  lda t0                      ; the high table: x's bit 8, the size
  xba
  and #1
  ora t3
  sta t5
  lda #3
  sta t4
  lda oam_n
  and #3
  tax
  beq :++
: asl t5
  asl t5
  asl t4
  asl t4
  dex
  bne :-
: lda oam_n
  lsr
  lsr
  tax
  A8
  lda t4
  eor #$FF
  and oam+512,x
  ora t5
  sta oam+512,x
  A16
  inc oam_n
@x: rts

; a twinkle centred on (t0, t1), at its step t4 (0-11: its tile and colour, BOOT_STAR)
BtStar:
  .a16
  .i16
  lda t4
  asl
  tax
  lda f:BOOT_STAR,x           ; its tile: 1 the 5×5, 2 the 3×3, 3 a dot; its top-left 2 / 1 / 0 off the middle
  and #$FF
  sta t2
  lda #3
  sec
  sbc t2
  sta t5
  lda t0
  sec
  sbc t5
  sta t0
  lda t1
  sec
  sbc t5
  sta t1
  lda f:BOOT_STAR+1,x
  and #$FF
  xba
  asl
  ora #$3000+256
  ora t2
  sta t2
  stz t3
  jmp BtPut

; the stars round the mark (t 100-150), each 24 frames (12 steps of 2)
BtStars:
  .a16
  .i16
  ldx #0
@l: lda f:BT_T
  sec
  sbc f:BOOT_STARS+4,x
  bmi @n
  cmp #24
  bcs @n
  lsr
  sta t4
  lda f:BOOT_STARS,x
  clc
  adc #BOOT_X0
  sta t0
  lda f:BOOT_STARS+2,x
  clc
  adc f:BT_OY
  sta t1
  phx
  jsr BtStar
  plx
@n: txa
  clc
  adc #6
  tax
  cpx #7*6
  bne @l
  rts

; the puff of dust as the cube lands (t 40-51): 6 dots from its foot, 2×2 then 1×1, cream then grey
BtDust:
  .a16
  .i16
  lda f:BT_T
  sec
  sbc #40
  cmp #12
  bcc :+
  rts
: sta t6
  ldx #$3000+260+(0 << 9)
  cmp #5
  bcc :+
  ldx #$3000+261+(0 << 9)
: cmp #6
  bcc :+
  ldx #$3000+261+(1 << 9)
: stx t2
  asl                         ; × 12
  adc t6
  asl
  asl
  tax
  lda #6
  sta t6
@l: lda f:BOOT_DUST,x
  and #$FF
  eor #$80
  sec
  sbc #$80
  clc
  adc #BOOT_X0+41
  sta t0
  lda f:BOOT_DUST+1,x
  and #$FF
  eor #$80
  sec
  sbc #$80
  clc
  adc f:BT_OY
  clc
  adc #41
  sta t1
  stz t3
  phx
  lda t2
  pha
  jsr BtPut
  pla
  sta t2
  plx
  inx
  inx
  dec t6
  bne @l
  rts

; the cube: falls (t 12-39) with its trail, lands squashed (40-45)
BtCube:
  .a16
  .i16
  lda f:BT_T
  sec
  sbc #12
  bcs :+
  rts
: cmp #40-12
  bcs @land
  sta t6                      ; the fall: BOOT_FALL (fall, trail 1, trail 2) a frame
  asl
  adc t6
  asl
  tax
  lda f:BOOT_FALL+4,x
  pha
  lda f:BOOT_FALL+2,x
  pha
  lda f:BOOT_FALL,x
  pha
  lda #0
  ldx #4 << 9
  jsr BtCubeAt                ; (A = the squash, X = its palette, the fall on the stack's top)
  pla
  lda #0
  ldx #6 << 9
  jsr BtCubeAt                ; the trail: a frame and two before, in shadow
  pla
  lda #0
  ldx #7 << 9
  jsr BtCubeAt
  pla
  rts
@land: sec
  sbc #39-12                  ; t 40-45: squash 1-6
  cmp #7
  bcc :+
  lda #0
: tax
  lda #0
  pha
  txa
  ldx #4 << 9
  jsr BtCubeAt
  pla
  rts
; the cube in squash A (0-6), palette X (<< 9), fall at 3,s ($8000: none)
BtCubeAt:
  .a16
  .i16
  stx t2
  sta t4
  lda 3,s
  cmp #$8000
  bne :+
  rts
: lda t4
  asl
  tax
  lda f:BOOT_TAB,x
  and #$FF
  eor #$80
  sec
  sbc #$80
  clc
  adc #BOOT_X0
  sta t0
  lda f:BOOT_TAB+1,x
  and #$FF
  eor #$80
  sec
  sbc #$80
  clc
  adc f:BT_OY
  clc
  adc 3,s
  sta t1
  lda t4                      ; its tiles: (k >> 2) × 64 + (k & 3) × 4
  and #3
  asl
  asl
  sta t5
  lda t4
  lsr
  lsr
  xba
  lsr
  lsr
  ora t5
  ora t2
  ora #$3000
  sta t2
  lda #2
  sta t3
  jmp BtPut

; the i's dot (t 84 on): drops in, bounces, white as it lands; a twinkle above it (u 8-19)
BtDot:
  .a16
  .i16
  lda f:BT_T
  sec
  sbc #84
  bcs :+
  rts
: sta t6
  cmp #8
  bcc @d
  cmp #20
  bcs @d
  sec
  sbc #8
  sta t4
  lda #BOOT_X0+(BOOT_DOTXY & $FF)+3
  sta t0
  lda f:BT_OY
  clc
  adc #(BOOT_DOTXY >> 8)-3
  sta t1
  jsr BtStar
@d: lda #0
  ldx t6
  cpx #13
  bcs :+
  lda f:BOOT_DOT,x
  and #$FF
  eor #$80
  sec
  sbc #$80
: clc
  adc f:BT_OY
  clc
  adc #BOOT_DOTXY >> 8
  sta t1
  lda #BOOT_X0+(BOOT_DOTXY & $FF)
  sta t0
  lda #$3000+256+(4 << 9)
  ldx t6
  cpx #8
  bcc :+
  cpx #10
  bcs :+
  lda #$3000+256+(5 << 9)
: sta t2
  stz t3
  jmp BtPut

; the letters (t 64 on): one every 4 frames, each jumps up and drops in, white for its first 2 frames
BtLetters:
  .a16
  .i16
  lda #0
@l: sta t6
  asl
  asl
  eor #$FFFF
  sec
  adc f:BT_T
  sec
  sbc #64
  bpl :+                      ; u = t - 64 - 4i
  jmp @n
:
  sta t4
  lda t6
  asl
  tax
  lda f:BOOT_LET,x
  and #$FF
  clc
  adc #BOOT_X0
  sta t0
  lda f:BOOT_LET+1,x
  and #$FF
  clc
  adc f:BT_OY
  sta t1
  lda t4
  cmp #6
  bcs :+
  tax
  lda f:BtLift,x
  and #$FF
  eor #$FFFF
  sec
  adc t1
  sta t1
: lda t6                      ; sprite 7 + i: its tiles
  clc
  adc #7
  pha
  and #3
  asl
  asl
  sta t5
  pla
  lsr
  lsr
  xba
  lsr
  lsr
  ora t5
  ldx #4 << 9
  ldy t4
  cpy #2
  bcs :+
  pha
  lda f:BT_T
  sec
  sbc #96
  cmp #3
  pla
  bcc :+                      ; (in the flash: lit, not white)
  ldx #5 << 9
: stx t2
  ora t2
  ora #$3000
  sta t2
  lda #2
  sta t3
  jsr BtPut
@n: lda t6
  inc a
  cmp #6
  beq :+
  jmp @l
: rts
