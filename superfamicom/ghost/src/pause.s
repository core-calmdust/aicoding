; GHOST TRAIN (SFC) — the pause's word (snd.s GamePause; the browser's pause shows PAUSE over the held game): PAUSE in
; five 16 × 16 sprites (tools/pause.js, OBJ palette 7) at the screen's middle, on OAM entries 0-4 and OBJ tiles 128-137 /
; 144-153. Both are lent: the tiles are read back from VRAM into PBK first and sent again on the way out, the OAM
; entries kept there too.
; Code in bank $81 (CODE1). PBK: bank $7F's spare block (after tut.s's TUT_SKY, before the 4 KB at $7FE000).

PBK = $7FDA00                ; the tiles (2 × 320 bytes), then OAM 0-19 and the high table's first 2 bytes
PB_OAM = PBK+640
PS_T = 128                   ; the first tile (the bottom row at +16)
PS_X = 128 - 40              ; the word's left (5 × 16 wide)
PS_Y = 100                   ; its top (the world's middle: lines 16-214)

.segment "CODE1"

PAUSE_T: .incbin "build/pause.bin"

; PauseShow: (in play, just after WaitFrame) the tiles kept, the word put up (sent by the pause's NMIs)
PauseShow:
  php
  AI16
  ; a quick NMI (no uploads: frame_ready is 0), then the vblank's rest for the read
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
@rd: lda f:PS_VR,x
  sta VMADDL
  lda f:PS_BK,x
  sta A1T0L
  lda #320
  sta DAS0L
  lda RDVRAML                ; (the read latch: as card.s ObjBackup)
  A8
  lda #1
  sta MDMAEN
  A16
  inx
  inx
  cpx #4
  bne @rd
  A8
  lda sh_inidisp
  sta INIDISP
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
  ldx #0
  ldy #0
: tya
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
  tya
  asl
  clc
  adc #PS_T
  A8
  sta oam+2,x
  lda #$3E                   ; priority 3, palette 7
  sta oam+3,x
  A16
  inx
  inx
  inx
  inx
  iny
  cpy #5
  bne :-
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
  lda #VR_OBJ + PS_T*16
  ldx #.loword(PAUSE_T)
  ldy #320
  jsl VqPush
  lda #VR_OBJ + (PS_T+16)*16
  ldx #.loword(PAUSE_T)+320
  ldy #320
  jsl VqPush
  plp
  rtl
PS_VR: .word VR_OBJ + PS_T*16, VR_OBJ + (PS_T+16)*16
PS_BK: .word .loword(PBK), .loword(PBK)+320

; PauseHide: (the pause over) the tiles and OAM put back and the brightness, by one more NMI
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
  lda #$80
  sta t6
  lda #^PBK
  sta t7
  lda #VR_OBJ + PS_T*16
  ldx #.loword(PBK)
  ldy #320
  jsl VqPush
  lda #VR_OBJ + (PS_T+16)*16
  ldx #.loword(PBK)+320
  ldy #320
  jsl VqPush
  lda #$0F
  sta sh_inidisp
  lda #1
  sta frame_ready
  lda nmi_count
: jsl SndPump
  cmp nmi_count
  beq :-
  stz vq_n
  stz vq_bytes
  plp
  rtl
