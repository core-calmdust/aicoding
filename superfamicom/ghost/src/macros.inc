; GHOST TRAIN (SFC) — register names and small macros
.p816
.smart -

; ---- PPU ----
INIDISP = $2100
OBSEL   = $2101
OAMADDL = $2102
OAMADDH = $2103
OAMDATA = $2104
BGMODE  = $2105
MOSAIC  = $2106
BG1SC   = $2107
BG2SC   = $2108
BG3SC   = $2109
BG4SC   = $210A
BG12NBA = $210B
BG34NBA = $210C
BG1HOFS = $210D
BG1VOFS = $210E
BG2HOFS = $210F
BG2VOFS = $2110
BG3HOFS = $2111
BG3VOFS = $2112
VMAIN   = $2115
VMADDL  = $2116
VMADDH  = $2117
VMDATAL = $2118
VMDATAH = $2119
M7A     = $211B
M7B     = $211C
CGADD   = $2121
CGDATA  = $2122
W12SEL  = $2123
W34SEL  = $2124
WOBJSEL = $2125
WH0     = $2126
WH1     = $2127
WH2     = $2128
WH3     = $2129
WBGLOG  = $212A
WOBJLOG = $212B
TM      = $212C
TS      = $212D
TMW     = $212E
TSW     = $212F
CGWSEL  = $2130
CGADSUB = $2131
mr_cg = $7FDE56              ; the play's CGWSEL / CGADSUB (beam.s MathRegs: the flashlight, or a dark stage)
mr_ad = $7FDE57
dk_rp = $7FDE58              ; (beam.s DarkFix: the entry is a repeat one)
dk_sw = $7FDE5A              ; (beam.s DkSwap: this frame's tables are a dark stage's)
DKO = $7FE600                ; (beam.s DkNote / DkWin: the far ghosts sunk in the dark; bank $7F, free in play)
dk_o0 = DKO                  ; the OAM entry the ghost's pieces start at (DkFar, when it wants a box)
dk_nb = DKO+2                ; the boxes noted this frame (× 8 bytes)
dk_wo = DKO+4                ; (hdma.s) WOBJSEL is the dark's ($2B) this frame
dk_nd = DKO+6                ; (DkFar → DkNote) this ghost's sprites want a box: drawn, unlit, its middle 72 px or more
                             ; from the light's
dk_fl = DKO+8                ; (DkBegin) the attic's lightning this frame: no ghost sunk (all of them seen, as in its flash)
dk_ob = DKO+14               ; (enemy.s EnBack) the OAM entry its extras start at
dk_bx = DKO+16               ; the boxes: left, right, top, bottom (screen px, lines 16 … 214)
DK_G = 12                     ; (beam.s: a dark stage's dark, of 31, taken off before the halving (DK_AD); pause.s)
DK_AD = $F7                  ; (beam.s: a dark stage's CGADSUB: subtract, half, OBJ 4-7, BG1-3, the backdrop)
DK_PS = 18                   ; (pause.s: a dark stage's pause, the whole screen: this taken off, halved)
COLDATA = $2132
SETINI  = $2133
MPYL    = $2134
MPYM    = $2135
MPYH    = $2136
APUIO0  = $2140
APUIO1  = $2141
APUIO2  = $2142
APUIO3  = $2143
WMDATA  = $2180
WMADDL  = $2181
WMADDM  = $2182
WMADDH  = $2183
; ---- CPU ----
NMITIMEN = $4200
WRMPYA  = $4202
WRMPYB  = $4203
WRDIVL  = $4204
WRDIVH  = $4205
WRDIVB  = $4206
HTIMEL  = $4207
VTIMEL  = $4209
MDMAEN  = $420B
HDMAEN  = $420C
MEMSEL  = $420D
RDNMI   = $4210
TIMEUP  = $4211
HVBJOY  = $4212
RDDIVL  = $4214
RDMPYL  = $4216
JOY1L   = $4218
DMAP0   = $4300
BBAD0   = $4301
A1T0L   = $4302
A1B0    = $4304
DAS0L   = $4305
DASB0   = $4307

; pad bits (JOY1L/H as a word)
PAD_R = $0010
PAD_L = $0020
PAD_X = $0040
PAD_A = $0080
PAD_RIGHT = $0100
PAD_LEFT = $0200
PAD_DOWN = $0400
PAD_UP = $0800
PAD_START = $1000
PAD_SELECT = $2000
PAD_Y = $4000
PAD_B = $8000

.macro A8
  sep #$20
  .a8
.endmacro
.macro A16
  rep #$20
  .a16
.endmacro
.macro I8
  sep #$10
  .i8
.endmacro
.macro I16
  rep #$10
  .i16
.endmacro
.macro AI8
  sep #$30
  .a8
  .i8
.endmacro
.macro AI16
  rep #$30
  .a16
  .i16
.endmacro

; VMARK n: (a VPROF test build) the line now → $7FE000 + 2n (keeps A, X, Y and the register sizes)
.macro VMARK n
.ifdef VPROF
  ; (raw rep/sep and immediates: the assembler's own idea of the register sizes must not change here)
  php
  .byte $C2, $30             ; rep #$30
  pha
  .byte $E2, $20             ; sep #$20
  lda f:$002137
  lda f:$00213F              ; (the low/high toggle back to low)
  lda f:$00213D
  xba
  lda f:$00213D
  .byte $29, $01             ; and #1
  xba
  .byte $C2, $20             ; rep #$20
  sta f:$7FE000+2*n
  pla
  plp
.endif
.endmacro

; sound (src/snd.s): an effect or a song by its name in build/snd.inc (16-bit A; A is changed)
.macro SFX n
  lda #n
  jsl SndSfx
.endmacro
.macro MUS n
  lda #n
  jsl SndPlay
.endmacro
