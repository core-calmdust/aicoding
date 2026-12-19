; GHOST TRAIN (SFC) — the game modes and the climb of the rounds (claude/sfc-ghost-spec.md §17)
; game.js: spd() = EASY 0.8, else min(2, 1 + (round − 1) × 0.2) × (ARCADE 1.15); capMul() = EASY 0.7, else
; 1 + (round − 1) × 0.15; drain() = 0.3 × (EASY 0.7, else 1 + (round − 1) × 0.1); bossHp(n, e) = EASY e, ARCADE n × 1.2;
; setSpeeds: the cart's speeds × roundScale (1, 1.1, 1.2 from the 3rd round; EASY: 1, its cruise 1.45). ARCADE adds a
; peekaboo every 420 frames (frame % 420 = 210, not with a boss, 400 px or more before the goal; not counted).
; The numbers are worked out once a stage (DifInit, from StageLoad) into a block in bank $7F ($E700-$E7FF: free but for
; the VPROF test build's marks at $E000-$E05F).
.segment "CODE1"

DIF = $7FE700
gm = DIF                     ; the mode: 0 NORMAL, 1 EASY, 2 ARCADE (kept through the title; set by the mode select)
d_sp = DIF+2                 ; spd() 8.8
d_cap = DIF+4                ; capMul() 8.8
d_drain = DIF+6              ; the battery's drain a frame (8.8 of its 100 × 256)
d_rs = DIF+8                 ; roundScale 8.8
d_wave = DIF+10              ; ARCADE's made-up wave (10 bytes: x, kind, y, a, fix, gi)
d_at = DIF+20                ; ARCADE: the stage's frames % 420
SV = DIF+32                  ; the ghosts' speeds × spd() (SV_* below)
KCAP = DIF+96                ; per kind its capture time × 2 × capMul() (ghost.s K_CAP2)
d_hard = DIF+22              ; 0 EASY, 1 the others (the bosses' extra tricks: game.js hard = !easy())
d_bout = DIF+24              ; the bonus stage: frames since OUT OF POWER! (0: not yet)
d_apk = DIF+26               ; ARCADE: a peekaboo waiting to come out (1), away from a BIG JUMP (game.js S.pkW)
EZ = DIF+128                 ; the lights' needs that EASY halves (EZ_* below; NORMAL / EASY)
EZ_COG = 0                   ; a cog (stage 7's, KING CUCKOO's): 6 / 3 frames
EZ_EMB = 2                   ; an ember (stage 11): 3 / 2
EZ_HAND = 4                  ; a hand (stage 13): 8 / 4
EZ_BALL = 6                  ; MR. MIDNIGHT's ball: 6 / 3 (8 until 2026-12-18)
EZ_CHAIR = 8                 ; THE MANOR's chair: 10 / 5
EZ_ROBE = 10                 ; its wardrobe: 18 / 10
EZ_H12 = 12                  ; a boss hit a frame (×16): MR. MIDNIGHT 16 / 19 (1.2)
EZ_H14 = 14                  ;   the others 16 / 22 (1.4)
EZ_N = 8
EZ_NRM: .word 6, 3, 8, 6, 10, 18, 16, 16
EZ_EAS: .word 3, 2, 4, 3, 5, 10, 19, 22
GM_NORMAL = 0
GM_EASY = 1
GM_ARCADE = 2

SV_SHEET = 0                 ; 0.45
SV_SHEETM = 2                ; 0.45 × 1.4 (let out of THE MANOR)
SV_EASE = 4                  ; 0.12 (× 64: the sheet's easing toward the cart)
SV_EASEM = 6
SV_POP = 8                   ; 0.9
SV_POPB = 10                 ; 0.9 × 1.1 (MR. MIDNIGHT's)
SV_IMP = 12                  ; 0.7
SV_BALD = 14                 ; 1.1 (× 64)
SV_BALF = 16                 ; 0.35
SV_COMET = 18                ; 2.1
SV_FRAME = 20                ; 1.05
SV_N = 11
SV_BASE: .word 115, 161, 8, 11, 230, 253, 179, 70, 90, 538, 269

; ---- DifInit: after the stage's header is read (st_cruise, st_fast, st_slow as built for the first round)
DifInit:
  AI16
  lda f:gm
  cmp #GM_EASY
  bne @ne
  lda #205                   ; 0.8
  sta f:d_sp
  lda #179                   ; 0.7
  sta f:d_cap
  lda #54                    ; 0.3 × 0.7 (× 256)
  sta f:d_drain
  lda #256
  sta f:d_rs
  lda #371                   ; the cruise 1.45 (the others as they are)
  sta st_cruise
  jmp @tab
@ne:
  ; r = min(round, 6) − 1: the speed's climb stops at 2 (round 6)
  lda round
  dec a
  cmp #5
  bcc :+
  lda #5
: sta m_a
  asl
  asl
  clc
  adc m_a                    ; × 5
  sta m_b
  asl
  asl
  asl
  clc
  adc m_b
  adc m_b
  adc m_a                    ; × 51 (0.2 × 256)
  clc
  adc #256
  sta f:d_sp
  lda f:gm
  cmp #GM_ARCADE
  bne :+
  lda f:d_sp
  ldx #294                   ; × 1.15
  jsr MulQ
  sta f:d_sp
: lda round                  ; capMul: 1 + (round − 1) × 0.15 (no cap: the browser's has none)
  dec a
  sta m_a
  ldx #38
  jsr MulQx
  clc
  adc #256
  sta f:d_cap
  lda round                  ; drain: 77 × (1 + (round − 1) × 0.1)
  dec a
  ldx #26
  jsr MulQx
  clc
  adc #256
  ldx #77
  jsr MulQ
  sta f:d_drain
  lda stage                  ; (the bonus stage: the cart at round 1's speeds, drain 0.5: game.js drain, setSpeeds)
  cmp #16
  bne :+
  lda #128
  sta f:d_drain
  lda #256
  bra @rs
: lda round                  ; roundScale
  cmp #3
  bcc :+
  lda #307
  bra @rs
: cmp #2
  bne :+
  lda #282
  bra @rs
: lda #256
@rs: sta f:d_rs
  cmp #256
  beq @tab
  tax
  lda st_cruise
  jsr MulQ
  sta st_cruise
  lda f:d_rs
  tax
  lda st_fast
  jsr MulQ
  sta st_fast
  lda f:d_rs
  tax
  lda st_slow
  jsr MulQ
  sta st_slow
@tab:
  ; EASY's halved needs (d_hard: 0 EASY)
  ldx #EZ_N*2-2
  lda f:gm
  cmp #GM_EASY
  beq @ez
: lda f:EZ_NRM,x
  sta f:EZ,x
  dex
  dex
  bpl :-
  lda #1
  bra @hd
@ez: lda f:EZ_EAS,x
  sta f:EZ,x
  dex
  dex
  bpl @ez
  lda #0
@hd: sta f:d_hard
  lda #0
  sta f:d_at
  sta f:d_bout
  sta f:d_apk
  ; the speeds and the capture times
  ldy #0
@sv: tyx
  lda f:SV_BASE,x
  pha
  lda f:d_sp
  tax
  pla
  jsr MulQ
  tyx
  sta f:SV,x
  iny
  iny
  cpy #SV_N*2
  bne @sv
  ldy #0
@kc: tyx
  lda f:K_CAP2,x
  pha
  lda f:d_cap
  tax
  pla
  jsr MulQ
  tyx
  sta f:KCAP,x
  iny
  iny
  cpy #18
  bne @kc
  rtl

; ---- BonusStepL: the bonus stage's frame (game.js stepBonus): nothing hurts (C.inv = 2); the battery flat and the
; light off → OUT OF POWER!, and 80 frames later the tally. Carry set: the tally now.
BonusStepL:
  AI16
  lda #2
  sta c_inv
  lda f:d_bout
  bne @run
  lda bat
  bne @n
  lda lit
  bne @n
  lda #1
  sta f:d_bout
  SFX SFX_DUD
  lda c_y
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  sec
  sbc #60
  tay
  lda c_x+1
  clc
  adc #70
  tax
  lda #PK_OUT
  jsl PopAddL
@n: clc
  rtl
@run: inc a
  sta f:d_bout
  cmp #82
  bcc @n
  rtl

; MulQ: A × X (unsigned 16 × 16) → A = bits 8-23 of the product, rounded (8.8 × 8.8 → 8.8). Keeps Y.
MulQ:
  .a16
  .i16
  sta m_a
  stx m_b
  A8
  lda m_a
  sta WRMPYA
  lda m_b
  sta WRMPYB                 ; lo × lo
  nop
  nop
  nop
  A16
  lda RDMPYL
  clc
  adc #$80                   ; (rounded)
  sta m_r
  stz m_r+2
  A8
  lda m_a+1
  sta WRMPYA
  lda m_b
  sta WRMPYB                 ; hi × lo
  nop
  nop
  nop
  A16
  lda RDMPYL
  clc
  adc m_r+1
  sta m_r+1
  A8
  lda #0
  adc #0
  sta m_r+3
  lda m_a
  sta WRMPYA
  lda m_b+1
  sta WRMPYB                 ; lo × hi
  nop
  nop
  nop
  A16
  lda RDMPYL
  clc
  adc m_r+1
  sta m_r+1
  A8
  lda m_r+3
  adc #0
  sta m_r+3
  lda m_a+1
  sta WRMPYA
  lda m_b+1
  sta WRMPYB                 ; hi × hi
  nop
  nop
  nop
  A16
  lda RDMPYL
  clc
  adc m_r+2
  sta m_r+2
  lda m_r+1
  rts
; MulQx: A × X where A is small (the round's step) → A = bits 0-15 (no shift)
MulQx:
  .a16
  sta m_a
  txa
  ldx m_a
  beq @z
  sta m_b
  lda #0
: clc
  adc m_b
  dex
  bne :-
  rts
@z: lda #0
  rts

; SpMulL: A (signed, 8.8 or any) × spd() → A (rounded). Keeps X, Y.
SpMulL:
  AI16
  phx
  cmp #$8000
  bcc @p
  eor #$FFFF
  inc a
  pha
  lda f:d_sp
  tax
  pla
  jsr MulQ
  eor #$FFFF
  inc a
  plx
  rtl
@p: pha
  lda f:d_sp
  tax
  pla
  jsr MulQ
  plx
  rtl

; BossHpL: X = boss × 2 (bo_k × 2) → A = its hit points × 16 by the mode (game.js bossHp: EASY e, ARCADE × 1.2)
BossHpL:
  AI16
  lda f:gm
  cmp #GM_EASY
  bne :+
  lda f:B_HPE-2,x
  rtl
: cmp #GM_ARCADE
  bne :+
  lda f:B_HPA-2,x
  rtl
: lda f:B_HP-2,x
  rtl
B_HPE: .word 120*16, 260*16, 280*16, 120*16
B_HPA: .word 252*16, 432*16, 480*16, 144*16

; ArcWave: ARCADE's peekaboo wave this frame? Carry set → d_wave holds the record (x, kind, y, a, fix, gi $FFFF)
ArcWaveL:
  AI16
  lda f:gm
  cmp #GM_ARCADE
  bne @x
  lda stage                  ; (not in the bonus stage)
  cmp #16
  bcc :+
@x: clc
  rtl
: lda st_flags
  and #2                     ; (a boss stage: not once the boss is about)
  beq :+
  lda f:bo_on
  bne @no
: lda f:d_at                ; (its own count of the stage's frames, % 420)
  inc a
  cmp #420
  bcc :+
  lda #0
: sta f:d_at
  cmp #210
  bne :+
  lda #1
  sta f:d_apk
: lda f:d_apk                ; one waiting?
  beq @no
  lda st_goal
  beq :+
  sec
  sbc #400
  cmp c_x+1
  bmi @drop
  beq @drop
: jsr NearBig                ; near a BIG JUMP: it waits (meeting the cart on the run-up or in the air)
  bcs @no
  lda #0
  sta f:d_apk
  lda #GK_PEEK
  sta f:d_wave+2
  jsl Rand16L
  and #$7F
  cmp #80
  bcc :+
  sbc #80
: clc
  adc #40
  adc cam_y+2
  sta f:d_wave+3
  lda #0
  sta f:d_wave+5
  sta f:d_wave+7
  lda #$FFFF
  sta f:d_wave+8
  sec
  rtl
@drop: lda #0
  sta f:d_apk
@no: clc
  rtl

; NearBig: carry set when the cart is from 320 px before a BIG JUMP's sign to 460 past it (= 520 px before the gap's lip
; to 260 past it: game.js S.pkW).
; The signs' list follows the checkpoints, the lamps and the gaps in cps_p (things.s DashDraw).
NearBig:
  .a16
  .i16
  lda [cps_p]                ; skip the checkpoints, the lamps and the gaps
  and #$FF
  asl
  asl
  inc a
  tay
  ldx #2
@sk: lda [cps_p],y
  and #$FF
  asl
  asl
  sta t0
  tya
  sec                        ; (+ 1)
  adc t0
  tay
  dex
  bne @sk
  lda [cps_p],y
  and #$FF
  beq @f
  tax
  iny
@l: lda c_x+1
  sec
  sbc [cps_p],y
  clc
  adc #320
  cmp #780                   ; (unsigned: −320 < cart − sign < 460)
  bcc @t
  iny
  iny
  iny
  iny
  dex
  bne @l
@f: clc
  rts
@t: sec
  rts
