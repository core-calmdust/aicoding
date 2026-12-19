; GHOST TRAIN (SFC) — the pause's word (snd.s GamePause; the browser's pause shows PAUSE over the held game): PAUSE in
; five 16 × 16 sprites (tools/pause.js) at the screen's middle, on OAM entries 0-4, over the held frame dimmed.
; Lent: OAM 0-4 (kept in PB_OAM) and five 16 × 16 blocks of OBJ tiles that no sprite of the held frame shows (read back
; from VRAM into PBK first, sent again on the way out; fixed tiles once showed in the ghosts that used them).
; The dim (こあ 2026-12-18「PAUSEの時、画面は暗くても文字だけは明るくてOK」): the colour math halves everything
; (hdma.s HdmaSwap while PS_ON is 1) but OBJ palettes 0-3, which take no colour math: those are halved in CGRAM. The
; word is on one of them (one no sprite on its lines uses, if there is one), its four colours (palette 7's 'm' 'l'
; '7' '1') put in bright on its lines by HDMA channel 0 (PS_CT, set at the NMI's end by sys.s).
; Code in bank $81 (CODE1). PBK: bank $7F's spare block (after tut.s's TUT_SKY, before debug.s's DBG at $7FDE00).

PBK = $7FDA00                ; the tiles (5 blocks × 128 bytes: top row 64, bottom row 64), then OAM 0-19 and the high
PB_OAM = PBK+640             ;   table's first 2 bytes
PB_CG = PBK+672              ; OBJ palettes 0-3 as they were (128 bytes; at first a map of the used tile blocks)
PB_CH = PB_CG+128            ; … halved (128)
PB_P7 = PB_CH+128            ; OBJ palette 7 (32): the word's colours
PS_ON = PB_P7+32             ; (byte) 1: in the pause, 2: just over (CGWSEL / CGADSUB back), 0: none
PS_CT = PS_ON+2              ; channel 0's table: 9 entries of 5 bytes and the end (46)
PS_TL = PS_CT+46             ; the five blocks' first tiles (5 words), to $7FDDFA
PS_X = 128 - 40              ; the word's left (5 × 16 wide)
PS_Y = 100                   ; its top (the world's middle: lines 16-214; shown on 101-116)

.segment "CODE1"

PAUSE_T: .incbin "build/pause.bin"

; PauseShow: (in play, just after WaitFrame) the tiles kept, the word put up (sent by the pause's NMIs)
PauseShow:
  php
  AI16
  ; the tile blocks (2 × 2 tiles; 8 a pair of tile rows, 128) that the held frame's sprites show (OAM 5 on)
  ldx #0
: A8
  lda #0
  sta f:PB_CG,x
  A16
  inx
  cpx #128
  bne :-
  stz t2                     ; (t2..t3: palettes 0-3 on the word's lines, a byte each)
  stz t3
  ldx #20
@us: lda oam+1,x
  and #$FF
  cmp #224
  bcs @un                    ; (hidden)
  sta t4
  txa                        ; its size bit: the high table's byte i >> 2, bit (i & 3) × 2 + 1
  lsr
  lsr
  lsr
  lsr
  tay
  txa
  lsr
  lsr
  and #3
  asl
  inc a
  sta t1
  lda oam+512,y
  ldy t1
: lsr
  dey
  bne :-
  and #1
  sta t1                     ; 1: 16 × 16
  lda oam+3,x                ; palettes 0-3 on lines 85-116 (the word's 101-116, sprites up to 16 tall)
  and #$08
  bne :+
  lda t4
  cmp #85
  bcc :+
  cmp #117
  bcs :+
  lda oam+3,x
  and #$06
  lsr
  phx
  tax
  A8
  lda #1
  sta t2,x
  A16
  plx
: lda oam+2,x                ; its tiles
  jsr PsMark
  lda t1
  beq @un
  lda oam+2,x
  inc a
  jsr PsMark
  lda oam+2,x
  clc
  adc #16
  jsr PsMark
  lda oam+2,x
  clc
  adc #17
  jsr PsMark
@un: inx
  inx
  inx
  inx
  cpx #512
  bcc @us
  ; five free blocks, from tile 128 on (wrapping)
  ldx #32
  ldy #0
@fb: lda f:PB_CG,x
  and #$FF
  bne @fn
  txa                        ; its first tile: (b >> 3) × 32 + (b & 7) × 2
  and #$78
  asl
  asl
  sta t4
  txa
  and #7
  asl
  ora t4
  phx
  tyx
  sta f:PS_TL,x
  plx
  iny
  iny
  cpy #10
  beq @fd
@fn: inx
  txa
  and #$7F
  tax
  cpx #32
  bne @fb
@ff: lda #480                 ; (fewer than five free: the last tiles, shared — not met in play)
  tyx
  sta f:PS_TL,x
  iny
  iny
  cpy #10
  bne @ff
@fd:
  ; the word's palette: the first of 0-3 not on its lines (3 if all are)
  ldx #0
: lda t2,x
  and #$FF
  beq :+
  inx
  cpx #3
  bne :-
: stx t5
  ; a quick NMI (no uploads: frame_ready is 0), then the vblank's rest for the reads
  lda nmi_count
: cmp nmi_count
  beq :-
  A8
  lda #$80
  sta INIDISP
  sta VMAIN
  lda #$81                   ; B → A, two registers
  sta DMAP0
  lda #<RDVRAML
  sta BBAD0
  lda #^PBK
  sta A1B0
  A16
  ldx #0
  ldy #.loword(PBK)
@rd: lda f:PS_TL,x            ; each block: its top row's 2 tiles, then the bottom's (+16)
  jsr PsRead
  lda f:PS_TL,x
  clc
  adc #16
  jsr PsRead
  inx
  inx
  cpx #10
  bne @rd
  A8                         ; OBJ palettes 0-3, then 7
  lda #128
  sta CGADD
  lda #$80
  sta DMAP0
  lda #$3B                   ; (RDCGRAM)
  sta BBAD0
  A16
  lda #.loword(PB_CG)
  sta A1T0L
  lda #128
  sta DAS0L
  A8
  lda #1
  sta MDMAEN
  lda #240
  sta CGADD
  A16
  lda #.loword(PB_P7)
  sta A1T0L
  lda #32
  sta DAS0L
  A8
  lda #1
  sta MDMAEN
  lda sh_inidisp
  sta INIDISP
  A16
  ldx #0                     ; palettes 0-3 halved
: lda f:PB_CG,x
  lsr
  and #$3DEF
  sta f:PB_CH,x
  inx
  inx
  cpx #128
  bne :-
  lda t5                     ; channel 0's table (5 bytes an entry: lines, CGADD ×2, the colour; 9 of them)
  asl
  asl
  asl
  asl
  sta t3                     ; (the palette's first colour − 128)
  stz t0
  ldx #0
@ct: stx t1
  lda t0
  asl
  tax
  lda f:PS_CL,x              ; (lines | the colour's index << 8)
  ldx t1
  A8
  sta f:PS_CT,x
  xba
  sta t4
  clc
  adc t3
  adc #128
  sta f:PS_CT+1,x
  sta f:PS_CT+2,x
  A16
  lda t4
  and #$0F
  asl
  sta t4
  ldy t0
  cpy #1
  bcc :+
  cpy #5
  bcs :+
  tax                        ; (entries 1-4: bright, palette 7's)
  lda f:PB_P7,x
  bra :++
: lda t3                     ; (the others: the palette's own, halved)
  asl
  adc t4
  tax
  lda f:PB_CH,x
: ldx t1
  sta f:PS_CT+3,x
  txa
  clc
  adc #5
  tax
  inc t0
  lda t0
  cmp #9
  bne @ct
  A8
  lda #0
  sta f:PS_CT,x
  A16
  stz cg_n                   ; (the held frame's palettes and tiles are in already: not again, so the NMI ends before
  stz vq_n                   ;   the frame and channel 0 is set for its top)
  stz vq_bytes
  lda #^PBK
  sta t7
  lda #128
  ldx #.loword(PB_CH)
  ldy #128
  jsl CgPush
  A8
  lda #1
  sta f:PS_ON
  A16
  ; OAM 0-4 kept, the word's five there (16 × 16: the high table's size bits)
  ldx #0
: lda oam,x
  sta f:PB_OAM,x
  inx
  inx
  cpx #20
  bne :-
  lda oam+512
  sta f:PB_OAM+20
  lda t5
  asl
  ora #$30                   ; priority 3, the palette
  sta t5
  ldx #0
  ldy #0
@wo: tya
  asl
  asl
  asl
  asl
  clc
  adc #PS_X
  A8
  sta oam,x
  lda #PS_Y
  sta oam+1,x
  A16
  phx
  tya
  asl
  tax
  lda f:PS_TL,x
  plx
  sta t4
  A8
  sta oam+2,x
  lda t4+1
  and #1
  ora t5
  sta oam+3,x
  A16
  inx
  inx
  inx
  inx
  iny
  cpy #5
  bne @wo
  A8
  lda #$AA
  sta oam+512
  lda oam+513
  and #$FC
  ora #$02
  sta oam+513
  A16
  ; the tiles, sent by every NMI of the pause
  lda #$80
  sta t6
  lda #^PAUSE_T
  sta t7
  ldx #0
@wt: phx
  lda f:PS_TL,x              ; (top: PAUSE_T + k × 64, bottom: + 320)
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  pha
  txa
  asl
  asl
  asl
  asl
  asl
  adc #.loword(PAUSE_T)
  tax
  pla
  ldy #64
  jsl VqPush
  plx
  phx
  lda f:PS_TL,x
  clc
  adc #16
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  pha
  txa
  asl
  asl
  asl
  asl
  asl
  adc #.loword(PAUSE_T)+320
  tax
  pla
  ldy #64
  jsl VqPush
  plx
  inx
  inx
  cpx #10
  bne @wt
  plp
  rtl
PS_CL: .byte 97, 3, 1, 3, 1, 7, 1, 6, 17, 5, 1, 3, 1, 7, 1, 6, 1, 5 ; channel 0: lines and colour (palette index)

; PsHdma: (hdma.s HdmaSwap's end, A8 = PS_ON, not 0) PS_ON 1: all halved by the colour math (OBJ
; palettes 0-3 by CGRAM), the flashlight's channels 5 / 6 off, channel 0 on; 2: the play's CGWSEL / CGADSUB back
PsHdma:
  .a8
  .i16
  dec a
  bne @bk
  stz CGWSEL
  lda f:mr_cg                ; (a dark stage: its dark kept, halved with the rest)
  cmp #$20
  beq :+
  lda #$7F
  sta CGADSUB
  lda #$E0
  sta COLDATA
  lda #$9F
  bra :++
: lda #$FF
  sta CGADSUB
  lda #$E0|DK_PS
  sta COLDATA
  lda #$BF                   ; (a dark stage: window 1 kept, the sprites' window with window 2: beam.s DkWin)
: and hdma_on
  ora #$01
  sta HDMAEN
  rtl
@bk: lda f:mr_cg
  sta CGWSEL
  lda f:mr_ad
  sta CGADSUB
  lda #0
  sta f:PS_ON
  lda hdma_on
  sta HDMAEN
  rtl

; PsNmi: (sys.s, the NMI's end, A8) PS_ON 1: channel 0 on PS_CT (the NMI's DMAs used its registers)
PsNmi:
  .a8
  .i16
  cmp #1
  bne :+
  lda #$03
  sta DMAP0
  lda #<CGADD
  sta BBAD0
  lda #^PS_CT
  sta A1B0
  ldx #.loword(PS_CT)
  stx A1T0L
: rtl

; PsMark: A = a tile (the low 9 bits) → its block marked used in PB_CG (X kept)
PsMark:
  .a16
  .i16
  and #$1FF
  phx
  pha
  and #$0F
  lsr
  sta t6
  pla
  lsr
  lsr
  lsr
  lsr
  lsr
  asl
  asl
  asl
  ora t6
  tax
  A8
  lda #1
  sta f:PB_CG,x
  A16
  plx
  rts

; PsRead: (vblank, channel 0 set to read VRAM) A = a tile → its 2 tiles (64 bytes) to Y (bank $7F), Y on 64
PsRead:
  .a16
  .i16
  and #$1FF
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  sta VMADDL
  sty A1T0L
  lda #64
  sta DAS0L
  lda RDVRAML                ; (the read latch: as card.s ObjBackup)
  A8
  lda #1
  sta MDMAEN
  A16
  tya
  clc
  adc #64
  tay
  rts

; PauseHide: (the pause over) the tiles, OAM and palettes put back, by one more NMI
PauseHide:
  php
  AI16
  ldx #0
: lda f:PB_OAM,x
  sta oam,x
  inx
  inx
  cpx #20
  bne :-
  lda f:PB_OAM+20
  sta oam+512
  stz vq_n
  stz vq_bytes
  stz cg_n
  lda #$80
  sta t6
  lda #^PBK
  sta t7
  ldx #0
  lda #.loword(PBK)
  sta t5
@wt: phx
  lda f:PS_TL,x
  jsr @one
  plx
  phx
  lda f:PS_TL,x
  clc
  adc #16
  jsr @one
  plx
  inx
  inx
  cpx #10
  bne @wt
  lda #128                   ; OBJ palettes 0-3 back
  ldx #.loword(PB_CG)
  ldy #128
  jsl CgPush
  A8
  lda #2
  sta f:PS_ON
  A16
  lda #1
  sta frame_ready
  lda nmi_count
: jsl SndPump
  cmp nmi_count
  beq :-
  stz vq_n
  stz vq_bytes
  stz cg_n
  plp
  rtl
@one: and #$1FF
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  ldx t5
  ldy #64
  jsl VqPush
  lda t5
  clc
  adc #64
  sta t5
  rts
