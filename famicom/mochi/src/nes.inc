; PETTANTAN! (Famicom) — hardware names and small macros
PPUCTRL   = $2000
PPUMASK   = $2001
PPUSTATUS = $2002
OAMADDR   = $2003
PPUSCROLL = $2005
PPUADDR   = $2006
PPUDATA   = $2007
OAMDMA    = $4014
APUSTATUS = $4015
JOY1      = $4016
JOY2      = $4017

; VRC6a (mapper 24)
VRC_PRG8  = $8000      ; 16 KB bank at $8000
VRC_PRGC  = $C000      ; 8 KB bank at $C000
VRC_CTRL  = $B003      ; W.PN MMDD: $A0 = PRG RAM on, 1 KB CHR banks, vertical mirroring
; VRC6b (mapper 26): address lines A0/A1 are swapped vs VRC6a, so xxx1 <-> xxx2.
VRC_R0 = $D000
VRC_R1 = $D002
VRC_R2 = $D001
VRC_R3 = $D003
VRC_R4 = $E000
VRC_R5 = $E002
VRC_R6 = $E001
VRC_R7 = $E003
VRC_IRQL  = $F000
VRC_IRQC  = $F002
VRC_IRQA  = $F001
VRC_P1    = $9000      ; pulse 1: $9000 MDDD VVVV, +LO period lo, +HI E... PPPP (mapper 26: LO=$x002, HI=$x001)
VRC_LO = 2
VRC_HI = 1
VRC_FREQ  = $9003
VRC_P2    = $A000
VRC_SAW   = $B000      ; $B000 ..AAAAAA rate, $B001 lo, $B002 E... PPPP

; pad bits (after read_pad: A B Select Start Up Down Left Right, high to low)
BTN_A     = $80
BTN_B     = $40
BTN_SEL   = $20
BTN_ST    = $10
BTN_U     = $08
BTN_D     = $04
BTN_L     = $02
BTN_R     = $01

; tile kinds in the level grid
TK_E      = 0
TK_SOLID  = 1
TK_PLAT   = 2
TK_LTOP   = 3
TK_LAD    = 4
TK_POLE   = 5
TK_CONVL  = 6
TK_CONVR  = 7
TK_STICKY = 8
TK_BLINK  = 9
TK_SPIKE  = 10

GRID      = $6000      ; 32 x 28 level grid (PRG RAM)

; 16-bit helpers
.macro ADD16 dst, src          ; dst += src (memory, 2 bytes each)
  clc
  lda dst
  adc src
  sta dst
  lda dst+1
  adc src+1
  sta dst+1
.endmacro
.macro MOV16 dst, src
  lda src
  sta dst
  lda src+1
  sta dst+1
.endmacro
.macro LDI16 dst, val
  lda #<(val)
  sta dst
  lda #>(val)
  sta dst+1
.endmacro
.macro NEG16 dst               ; dst = -dst
  sec
  lda #0
  sbc dst
  sta dst
  lda #0
  sbc dst+1
  sta dst+1
.endmacro
