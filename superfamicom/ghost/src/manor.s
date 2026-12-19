; GHOST TRAIN (SFC) — THE MANOR, the last boss (game.js stepManor, furnLaunch, drawBoss's house, the furniture and the
; orbs in stepShots / drawShot; claude/sfc-ghost-spec.md §14)
; The house comes up from behind, leaps the cart and runs on ahead down the track. It opens its windows one at a time
; (light the ghost in the open one until the glass breaks: 75 frames) and throws its furniture back onto the rail in
; front of the cart: chairs, and once a window is broken every third piece a wardrobe. Each piece is marked where it
; lands, only on whole rail (furnLaunch); light it to smash it, or jump it. With the three windows gone it turns at bay
; and the eye in its door opens: three slow orbs at a time at the lamp; light the eye (120 frames) to bring it down.
; Code in bank $82 (CODE2, with boss.s).
;
; bo_sx: the house's left on screen (12.4, the browser's B.sx − 36), bo_sy its bob (12.4); its top on screen is
; mn_my + bo_sy (the browser's manorY: my eases to the cart's height − 92). bo_hp is the bar: the windows left × 640
; while it runs, the eye's core (120 × 16) in the door.

; THE MANOR's poses: the body 0-2 (the roof's sway; the wheels' rims and hubs in it), 3 at bay with its door open
; (dark), then the small ones (tools/extract-boss.js)
MN_WD = 3
MN_PB = 4                   ; a pane blinking, open (its ghost), the ghost lit, broken
MN_PO = 5
MN_PH = 6
MN_PX = 7
MN_SU = 8                  ; an open shutter's boards
MN_CB = 9                  ; + the capture bar (0-8)
MN_DM = 18                  ; + the mouth's gape (2, 3, 4, 5, 6, 8 … 16; its band only, ending above the wheels)
MN_EW = 28                  ; + ringed red
MN_EP = 30                  ; + lit
MN_WH = 32                  ; + the spokes' turn (8)
MN_DU = 40                  ; + (f + wheel's x) mod 15
MN_VN = 55                  ; + swing + 2
MN_SM = 60                  ; + run × 12 + t / 4
MN_FC = 84                  ; + turn (8; 4-7 are 0-3 flipped), 92 lit
MN_FR = 93                  ; (101 lit)
MN_FB = 102                 ; + the lit bar (0-7)
MN_LM = 110                 ; + robe × 2 + blink
MN_OB = 114                 ; + blink
MN_PTR = 116
MN_LIT = 117
MN_CELL = 118
MN_THROW = 30000            ; sh_t of a piece of furniture still in the house (− this: waiting to be thrown)

mn_my = ck_ph               ; its height on screen (12.4)
mn_hp = ck_pa               ; windows left
mn_wo = ck_sn               ; the open window ($FFFF none)
mn_open = ck_cs             ;   frames open
mn_next = ck_bx             ; bo_t from which the next may open
mn_fp = ck_by               ; a throw is due
mn_fw = ck_cog              ; the throw's wind-up: frames left
mn_fq = ck_cogt             ; the piece being wound up (its shot × 2)
mn_fn = bo_cyc              ; pieces thrown
mn_win = bo_nth             ; the windows still whole (bits)

.segment "HIBSS"
mn_wc: .res 6               ; per window its light (frames)
mn_dq: .res 2               ; the eye: orbs still to spit
mn_dqt: .res 2              ;   frames since the first

.segment "CODE2"

MN_WX: .word 20, 76, 48     ; game.js manorWin
MN_WY: .word 34, 34, 14
MN_THR: .word 170, 140, 120 ; a throw every … frames, by the windows broken
MN_TT: .word 100, 90, 112, 82, 124, 136   ; furnLaunch's T
MN_BUMP: .word 0, .loword(-2), .loword(-3), .loword(-3), .loword(-3), .loword(-2), 0

; ManorInit (BossStart): coming up from behind (the browser's −140), the three windows whole
ManorInit:
  .a16
  .i16
  lda #.loword(-176*16)
  sta bo_sx
  stz bo_sy
  lda #3
  sta mn_hp
  lda #7
  sta mn_win
  lda #$FFFF
  sta mn_wo
  sta mn_fq
  stz mn_open
  stz mn_next
  stz mn_fp
  stz mn_fw
  stz mn_fn
  lda #0
  sta f:mn_wc
  sta f:mn_wc+2
  sta f:mn_wc+4
  sta f:mn_dq
  sta f:mn_dqt
  jsr MnCsy
  sta mn_my
  rts

; ManorReset (BossRespawn, after a miss): back in from the right, running or at bay as it was (bossReset)
ManorReset:
  .a16
  lda #1
  ldx mn_hp
  bne :+
  inc a
: sta bo_st
  stz mn_fp
  stz mn_fw
  lda #$FFFF
  sta mn_fq
  lda #0
  sta f:mn_dq
  rts

; MnCsy: A = (the cart's y on screen − 92) × 16
MnCsy:
  .a16
  lda c_y
  jsr BAsr6
  sec
  sbc cam_y+2
  sec
  sbc #92
  asl
  asl
  asl
  asl
  rts

; MnWhere: bqx / bqy = the house's top left in the world (whole px)
MnWhere:
  .a16
  lda bo_sx
  jsr BAsr4
  clc
  adc cam_x+2
  sta bqx
  lda mn_my
  clc
  adc bo_sy
  jsr BAsr4
  clc
  adc cam_y+2
  sta bqy
  rts

ManorStep:
  .a16
  .i16
  ; its height: eases (0.05) to the cart's − 92
  jsr MnCsy
  sec
  sbc mn_my
  ldy #13
  jsr MulF2
  clc
  adc mn_my
  sta mn_my
  lda bo_st
  beq @enter
  jmp @run
@enter:
  ; ---- it comes up from behind and leaps clean over the cart: k = t / 110 eased (k² (3 − 2k)), x −140 → 146, up
  ; sin(k π) × 76
  lda bo_t
  cmp #50
  bne @n50
  SFX SFX_ROAR
@n50:
  lda bo_t
  cmp #110
  bcc :+
  lda #110*16
  sta bo_sx
  stz bo_sy
  lda #1
  sta bo_st
  stz bo_t
  lda #14
  sta shake
  SFX SFX_THUD
  rts
: A8
  sta WRMPYA
  lda #149                   ; (t × 2.328: k × 256)
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYL
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  sta bq0                    ; k (0-255)
  A8
  sta WRMPYA
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYH
  and #$FF
  sta bq1                    ; k² (× 256)
  A8
  lda bq0
  sta WRMPYA
  lda bq1
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYL                 ; (k³ >> 7)
  asl
  xba
  and #$FF
  bcc :+
  ora #$100
: sta bq2
  lda bq1
  asl
  adc bq1
  sec
  sbc bq2                    ; e = 3k² − 2k³ (× 256)
  cmp #256
  bcc :+
  lda #255
: A8
  sta WRMPYA
  lda #143
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYL
  lsr
  lsr
  lsr                        ; e × 286 / 16 (12.4)
  sec
  sbc #176*16
  sta bo_sx
  lda bq0
  lsr
  jsr SinA
  ldy #76
  jsr MulF2
  asl
  asl
  asl
  asl
  eor #$FFFF
  inc a
  sta bo_sy
  rts
@run:
  ; ---- it runs on ahead (146 ± 10 over sin(t / 50)), bobbing (−|sin(t / 7)| × 3); at bay in the door nearer
  ; (124 ± 4), rocking (sin(t / 23) × 3)
  lda bo_t
  ldy #$00D1
  jsr Ang
  jsr SinA
  ldx bo_st
  cpx #2
  beq :+
  ldy #80
  jsr MulF2
  asl
  clc
  adc #110*16
  bra :++
: ldy #64
  jsr MulF2
  clc
  adc #88*16
: sec
  sbc bo_sx
  ldy #13
  jsr MulF2
  clc
  adc bo_sx
  sta bo_sx
  lda bo_st
  cmp #2
  beq :+
  lda bo_t
  ldy #$05D2
  jsr Ang
  jsr SinA
  bpl :++
  eor #$FFFF
  inc a
  bra :++
: lda bo_t
  ldy #$01C6
  jsr Ang
  jsr SinA
  eor #$FFFF
  inc a
: ldy #48
  jsr MulF2
  eor #$FFFF
  inc a
  sta bo_sy
  jsr MnWhere
  lda bo_st
  cmp #2
  bne @win
  jmp MnDoor
@win:
  ; ---- the windows open one at a time (t % 70 = 30, none open, from mn_next): the next of those still whole
  lda mn_wo
  bpl @open
  lda bo_t
  ldx #70
  jsr Div8
  cpx #30
  beq @lj0
  jmp @furn
@lj0:
  sta bq0
  lda bo_t
  cmp mn_next
  bcs @lj1
  jmp @furn
@lj1:
  ldy #0                     ; the whole ones
  ldx #0
: lda mn_win
  and f:BIT_3,x
  beq :+
  iny
: inx
  inx
  cpx #6
  bne :--
  tyx
  lda bq0
  jsr Div8                   ; X = which of them
  stx bq1
  ldx #0
@wf: lda mn_win
  and f:BIT_3,x
  beq :+
  dec bq1
  bmi @wg
: inx
  inx
  bra @wf
@wg: txa
  lsr
  sta mn_wo
  stz mn_open
  SFX SFX_CREAK
@open:
  inc mn_open
  lda mn_wo
  asl
  tax
  lda f:MN_WX,x
  clc
  adc bqx
  sta bq8                    ; the window (world)
  lda f:MN_WY,x
  clc
  adc bqy
  sta bq9
  lda mn_open
  cmp #13
  bcc @dk
  lda bq8
  sta t0
  lda bq9
  sta t1
  lda #10
  sta t2
  ldx #0
  jsl InBeamL
  bcc @dk
  lda mn_wo
  asl
  tax
  lda f:mn_wc,x
  inc a
  pha
  lda f:d_hard               ; (EASY: 1.375 a frame, 3 frames in 8 count twice)
  bne :+
  lda frame
  and #7
  cmp #3
  bcs :+
  pla
  inc a
  pha
: pla
  sta f:mn_wc,x
  lda #3
  sta bo_hit
  jsl SndHit6
@dk:
  lda mn_wo
  asl
  tax
  lda f:mn_wc,x
  cmp #75
  bcs @lj2
  jmp @whole
@lj2:
  ; the glass breaks: +2000, a window less (to the door with none left)
  SFX SFX_GLASS
  lda mn_wo
  asl
  tax
  lda bo_t
  clc
  adc #90
  sta mn_next
  lda f:BIT_3,x
  trb mn_win
  lda #16
  sta t0
  ldx bq8
  ldy bq9
  lda #SC_8
  jsl SparksL
  lda #$2000
  ldx bq8
  ldy bq9
  dey
  dey
  dey
  dey
  dey
  dey
  dey
  dey
  dey
  dey
  sty bqa
  ldy #PK_NUMG
  sty bqb
  ldy bqa
  jsr MnPts
  lda #$FFFF
  sta mn_wo
  lda #8
  sta shake
  dec mn_hp
  lda mn_hp
  asl
  asl
  asl
  asl
  asl
  asl
  asl
  sta bo_hp                  ; × 640 (128 + 512)
  asl
  asl
  clc
  adc bo_hp
  sta bo_hp
  lda mn_hp
  bne @furn
  ldx mn_fq                  ; (a piece still in the house stays there)
  cpx #$FFFF
  beq :+
  stz sh_k,x
  lda #$FFFF
  sta mn_fq
: stz mn_fw
  stz mn_fp
  SFX SFX_ROAR
  lda #2                     ; at bay: the eye's core full
  sta bo_st
  stz bo_t
  lda bo_max
  sta bo_hp
  stz bo_pend
  stz bo_wind
  rts
@whole:
  lda mn_open
  cmp #60
  bne :+
  lda #90                    ; at 60 its ghost comes out (if the way is clear)
  jsr MnClear
  bcc :+
  SFX SFX_SPIT
  jsr MnSheet
  bra @furn
: lda mn_open
  cmp #161
  bcc @furn
  lda #$FFFF
  sta mn_wo
@furn:
  ; ---- the furniture: a throw due every THROW frames (170, 140, 120 by the windows broken); every 3 frames it looks
  ; for a fair place (furnLaunch), then winds up 20 frames (its door gapes) and throws
  lda #3
  sec
  sbc mn_hp
  sta bq0                    ; broke
  asl
  tax
  lda f:MN_THR,x
  sta bq1
  lda bo_t
  ldx bq1
  jsr Div8
  txa
  clc
  adc #40
  cmp bq1
  bne :+
  lda #1
  sta mn_fp
: lda mn_fp
  beq @fw
  lda mn_fw
  bne @fw
  lda bo_t
  ldx #3
  jsr Div8
  cpx #0
  bne @fw
  stz bq2                    ; a chair, or a wardrobe every third piece once a window is broken (EASY: chairs only)
  lda bq0
  beq :+
  lda f:d_hard
  beq :+
  lda mn_fn
  ldx #3
  jsr Div8
  cpx #2
  bne :+
  inc bq2
: jsr FurnLaunch
  bcs @fw
  SFX SFX_CREAK
  stz mn_fp
  lda #20
  sta mn_fw
  rts
@fw:
  lda mn_fw
  beq :+
  dec mn_fw
  bne :+
  SFX SFX_TOSS
  ldx mn_fq
  jsr FurnThrow
  inc mn_fn
  lda #$FFFF
  sta mn_fq
: rts

; MnDoor: at bay, the eye in the door (t > 40): it blinks red 24 frames, then spits three orbs, one every 18 frames,
; slowly at the lamp; light it (r 15) to burn its core
MnDoor:
  .a16
  lda bo_t
  cmp #41
  bcs :+
  rts
: lda bo_t
  ldx #100
  jsr Div8
  cpx #60
  bne :+
  lda #1
  sta bo_pend
: lda bo_pend
  beq @w
  lda bo_wind
  bne @w
  lda f:mn_dq
  bne @w
  lda #154
  jsr MnClear
  bcc @w
  stz bo_pend
  SFX SFX_HAT
  lda #24
  sta bo_wind
@w: lda bo_wind
  beq :+
  dec bo_wind
  bne :+
  lda #3
  sta f:mn_dq
  lda #0
  sta f:mn_dqt
: lda f:mn_dq
  beq @eye
  lda f:mn_dqt
  inc a
  sta f:mn_dqt
  dec a
  ldx #18
  jsr Div8
  cpx #0
  bne @eye
  SFX SFX_SPIT
  jsr MnOrb
  lda f:mn_dq
  dec a
  sta f:mn_dq
@eye:
  lda bqx
  clc
  adc #48
  sta bq8
  sta t0
  lda bqy
  clc
  adc #70
  sta bq9
  sta t1
  lda #15
  sta t2
  ldx #0
  jsl InBeamL
  bcc @dark
  lda bo_hp
  sec
  sbc f:EZ+EZ_H14           ; (EASY × 1.4)
  sta bo_hp
  lda #4
  sta bo_hit
  jsl SndHit6
  lda frame
  and #3
  bne @dark
  lda #2
  sta t0
  lda frame
  asl
  asl
  asl
  eor frame
  and #15
  sec
  sbc #8
  clc
  adc bq8
  tax
  ldy bq9
  lda #SC_L
  jsl SparksL
@dark:
  lda bo_hp
  beq :+
  bpl @r
: lda bq8                    ; (bossDie at (x + 48, y + 60))
  sta bo_wx
  lda bqy
  clc
  adc #60-18
  sta bo_wy
  jmp BossDie
@r: rts

BIT_3: .word 1, 2, 4

; MnPts: A = points (BCD), X / Y = where (world), bqb = the pop's kind
MnPts:
  .a16
  sta t0
  stz t1
  phx
  phy
  sed
  clc
  lda score
  adc t0
  sta score
  lda score+2
  adc #0
  sta score+2
  cld
  lda t0
  pha
  jsl LifeCheckL
  pla
  sta t0
  stz t1
  ply
  plx
  lda bqb
  jsl PopAddL
  rts

; MnClear (clearAhead): A = frames → carry set if the cart is on the rail and its next A frames (from the 10th) pass
; no broken rail within 28 px
MnClear:
  .a16
  ldx c_rail
  cpx #$FFFF
  beq @no
  pha
  lda #10
  jsr PathAt
  sec
  sbc #28
  sta bqf
  pla
  jsr PathAt
  clc
  adc #28
  sta bqe
  jmp GapsClear
@no: clc
  rts

; MnSheet: a sheet ghost let out of the open window (bq8, bq9), 1.4 × the speed (g_fix 2)
MnSheet:
  .a16
  ldx #0
: lda g_st,x
  beq :+
  inx
  inx
  cpx #MAXG*2
  bne :-
  rts
: lda #GST_MOVE
  sta g_st,x
  lda #GK_SHEET
  sta g_k,x
  stz g_xf,x
  stz g_cap,x
  stz g_lit,x
  stz g_vy,x
  stz g_ct,x
  stz g_ang,x
  stz g_t,x
  lda #2
  sta g_fix,x
  lda #$FFFF
  sta g_gi,x
  lda bq8
  sta g_x,x
  lda bq9
  jsr BAsl6
  sta g_y,x
  sta g_by,x
  rts

; FurnLaunch (furnLaunch): bq2 = robe → carry clear and mn_fq = a shot kept for it (sh_k 4, waiting) with where it
; will land: the rail 34 px past the cart's place T frames on (T in MN_TT), at least 70 px past where the cart is when
; it lands, no broken rail from 80 px before to 50 after nor on the cart's way there, no other piece within 90
FurnLaunch:
  .a16
  .i16
  lda #64                    ; (the wind-up and the flight: 20 + 44)
  jsr PathAt
  sta bqb
  ldx #0
@t: stx bq3
  lda f:MN_TT,x
  sta bq1
  jsr PathAt
  clc
  adc #34
  sta bq4                    ; x
  sec
  sbc bqb
  bpl @lj3
  jmp @n
@lj3:
  cmp #70
  bcs @lj4
  jmp @n
@lj4:
  lda bq4
  clc
  adc #50
  sta bqe
  lda bq1
  sec
  sbc #40
  jsr PathAt
  sec
  sbc #28
  sta bqf
  lda bq4
  sec
  sbc #80
  cmp bqf
  bpl :+
  sta bqf
: jsr GapsClear
  bcc @n
  ldx #0                     ; no other piece near
: lda sh_k,x
  cmp #4
  bne :++
  lda sh_lx,x
  sec
  sbc bq4
  bpl :+
  eor #$FFFF
  inc a
: cmp #90
  bcc @n
: inx
  inx
  cpx #BSHOT*2
  bne :---
  lda bq4
  sta bq8
  lda cam_y+2
  sec
  sbc #60
  sta bqd
  jsr RailBelow
  bcs @n
  sta bq5
  jsr ShotFree
  bcs @no
  lda #4
  sta sh_k,x
  lda #0
  sta f:ck_lp,x              ; (no picture drawn whole yet: MnShotDraw)
  lda bq2
  sta sh_c,x
  lda #.loword(-MN_THROW)
  sta sh_t,x
  stz sh_cap,x
  lda #123                   ; (g 0.12)
  sta sh_g,x
  lda bq4
  sta sh_lx,x
  lda bq5
  sta sh_ly,x
  stx mn_fq
  clc
  rts
@n: ldx bq3
  inx
  inx
  cpx #12
  beq @lj5
  jmp @t
@lj5:
@no: sec
  rts

; FurnThrow: X = the piece → thrown from the door (x + 48, y + 40) to land in 44 frames: vx = dx / 44,
; vy = (dy − 0.5 × 0.12 × 44²) / 44 (it falls as game.js has it: vy += g, then y += vy)
FurnThrow:
  .a16
  .i16
  cpx #$FFFF
  bne :+
  rts
: lda sh_k,x
  cmp #4
  beq :+
  rts
: jsr MnWhere
  lda bqx
  clc
  adc #48
  sta sh_x,x
  lda bqy
  clc
  adc #40
  sta sh_y,x
  stz sh_xf,x
  stz sh_yf,x
  stz sh_t,x
  lda #44
  sta bq7
  lda sh_lx,x
  sec
  sbc sh_x,x
  stz bqa
  sta bqb
  stz bqc
  bpl :+
  dec bqc
: phx
  jsr DivS
  plx
  sta sh_vx,x
  ; (dy × 1024 − 118948) as 24 bits: the low byte $5C, bits 8-23 = dy × 4 − $1D1
  lda #$5C
  sta bqa
  lda sh_ly,x
  sec
  sbc sh_y,x
  asl
  asl
  sec
  sbc #$1D1
  sta bqb
  stz bqc
  bpl :+
  dec bqc
: phx
  jsr DivS
  plx
  sta sh_vy,x
  rts

; MnOrb: an orb from the eye (x + 48, y + 70) straight at the lamp at 1.1 a frame, carried along with the cart
MnOrb:
  .a16
  .i16
  jsr ShotFree
  bcc :+
  rts
: lda #5
  sta sh_k,x
  stz sh_t,x
  stz sh_cap,x
  stz sh_g,x
  stz sh_xf,x
  stz sh_yf,x
  lda #$8000
  sta sh_lx,x
  lda bqx
  clc
  adc #48
  sta sh_x,x
  lda bqy
  clc
  adc #70
  sta sh_y,x
  lda lx
  sec
  sbc sh_x,x
  sta bq4                    ; dx
  lda ly
  sec
  sbc sh_y,x
  sta bq5                    ; dy
  ; both halved until under 128 (their ratio is what counts)
@sh: lda bq4
  bpl :+
  eor #$FFFF
  inc a
: cmp #128
  bcs @h
  lda bq5
  bpl :+
  eor #$FFFF
  inc a
: cmp #128
  bcc @hd
@h: lda bq4
  cmp #$8000
  ror
  sta bq4
  lda bq5
  cmp #$8000
  ror
  sta bq5
  bra @sh
@hd:
  ; d = √(dx² + dy²)
  lda bq4
  jsr MnSq
  sta bq6
  lda bq5
  jsr MnSq
  clc
  adc bq6
  jsr ISqrt
  bne :+
  inc a
: sta bq6
  ; vx = dx × 282 / d (8.8), vy = dy × 282 / d × 4 (1/1024)
  lda bq4
  jsr @v
  sta sh_vx,x
  lda bq5
  jsr @v
  asl
  asl
  sta sh_vy,x
  rts
@v: phx
  stz bq7
  cmp #$8000
  bcc :+
  inc bq7
  eor #$FFFF
  inc a
: sta bq0                    ; |d| × 282 = |d| × 26 + |d| × 256
  A8
  sta WRMPYA
  lda #26
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda bq0
  xba
  clc
  adc RDMPYL
  ldx bq6
  jsr Div8
  ldx bq7
  beq :+
  eor #$FFFF
  inc a
: plx
  rts

; MnSq: A (−127 … 127) → A²
MnSq:
  .a16
  bpl :+
  eor #$FFFF
  inc a
: A8
  sta WRMPYA
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  rts

; ISqrt: A (0-32767) → A = ⌊√A⌋
ISqrt:
  .a16
  sta bq0
  stz bq1
  lda #$4000
@b: cmp bq0
  bcc @l
  beq @l
  lsr
  lsr
  bne @b
@l: sta bq2
  beq @d
  lda bq1
  clc
  adc bq2
  sta bq3
  lda bq0
  cmp bq3
  bcc @s
  sbc bq3
  sta bq0
  lda bq1
  lsr
  clc
  adc bq2
  sta bq1
  bra @nx
@s: lsr bq1
@nx: lda bq2
  lsr
  lsr
  bra @l
@d: lda bq1
  rts

; ---- the shots (ShotsStep: kind 4 furniture, 5 the orbs); X = the shot, kept ----
MnShot:
  .a16
  .i16
  cmp #5
  bne :+
  jmp MnOrbStep
: lda sh_t,x
  bpl :+
  rts                        ; (still in the house)
: jsr FnKind
  lda sh_g,x
  bne @lj6
  jmp @lit
@lj6:
  ; in the air: x += vx, vy += g, y += vy; down at 44 frames: on its spot, a bump, a thud
  lda sh_xf,x
  clc
  adc sh_vx,x
  sta t0
  and #$FF
  sta sh_xf,x
  lda t0
  jsr BAsr8
  clc
  adc sh_x,x
  sta sh_x,x
  lda sh_vy,x
  clc
  adc sh_g,x
  sta sh_vy,x
  clc
  adc sh_yf,x
  sta t0
  and #1023
  sta sh_yf,x
  lda t0
  jsr BAsr10
  clc
  adc sh_y,x
  sta sh_y,x
  lda sh_t,x
  cmp #44
  bcc @lit
  lda sh_lx,x
  sta sh_x,x
  lda sh_ly,x
  sta sh_y,x
  stz sh_xf,x
  stz sh_yf,x
  stz sh_g,x
  SFX SFX_THUD
  lda shake
  cmp #4
  bcs :+
  lda #4
  sta shake
: phx
  lda #6
  sta t0
  lda sh_y,x
  dec a
  dec a
  tay
  lda sh_x,x
  tax
  lda #SC_8
  jsl SparksL
  plx
@lit:
  ; lit (x, y − H / 2, W / 2 + 3): 10 frames a chair (+200), 18 a wardrobe (+500)
  lda sh_x,x
  sta t0
  lda sh_y,x
  sec
  sbc bqe
  sta t1
  lda bqc
  clc
  adc #3
  sta t2
  phx
  jsl InBeamL
  plx
  bcc @dk
  jsl SndHit6
  inc sh_cap,x
  lda sh_cap,x
  cmp bqf
  bcc @dk
  stz sh_k,x
  SFX SFX_GLASS
  phx
  lda #PK_NUM
  sta bqb
  lda sh_y,x
  sec
  sbc bqd
  sec
  sbc #6
  tay
  lda sh_x,x
  tax
  lda bqg
  jsr MnPts
  lda 1,s
  tax
  lda bqh
  sta t0
  lda sh_y,x
  sec
  sbc bqe
  tay
  lda sh_x,x
  tax
  lda #SC_8
  jsl SparksL
  plx
  rts
@dk:
  ; down: the cart's box (x − 14 … x + 14, y − 26 … y − 2) over it (x ± W / 2, y − H + 2 … y) wrecks it — the box's
  ; front and the piece's top 2 dots in from the browser's (cartBox x + 16, y − H): the cart's picture ends at x + 14,
  ; and the pad is read a frame late here (こあ 2026-12-18「ラスボスの家具の当たり判定が大きいような」)
  lda sh_g,x
  bne @off
  lda c_inv
  bne @off
  lda c_x+1
  clc
  adc #14
  clc
  adc bqc
  cmp sh_x,x
  bmi @off
  beq @off
  lda c_x+1
  sec
  sbc #14
  sec
  sbc bqc
  cmp sh_x,x
  bpl @off
  lda c_y
  jsr BAsr6
  sta t0
  sec
  sbc #4
  clc
  adc bqd
  cmp sh_y,x
  bmi @off
  beq @off
  lda t0
  sec
  sbc #26
  cmp sh_y,x
  bpl @off
  lda #1
  sta bo_kill
@off:
  lda sh_x,x
  sec
  sbc cam_x+2
  cmp #.loword(-40)
  bpl :+
  stz sh_k,x
: rts

; FnKind: X = a piece of furniture → bq6 = wardrobe × 2, and its measures (game.js stepShots / furnCanvas): bqc = W / 2,
; bqd = H, bqe = H / 2, bqf = the light it takes, bqg = its points, bqh = its sparks, bq7 = its first pose, bq9 = half
; its picture's height (22, 26). Keeps X.
FnKind:
  .a16
  lda sh_c,x
  bne :+
  stz bq6
  lda #6
  sta bqc
  lda #12
  sta bqd
  lda #6
  sta bqe
  lda f:EZ+EZ_CHAIR         ; (EASY 5)
  sta bqf
  lda #$0200
  sta bqg
  lda #10
  sta bqh
  lda #MN_FC
  sta bq7
  lda #11
  sta bq9
  rts
: lda #2
  sta bq6
  lda #8
  sta bqc
  lda #24
  sta bqd
  lda #12
  sta bqe
  lda f:EZ+EZ_ROBE          ; (EASY 10)
  sta bqf
  lda #$0500
  sta bqg
  lda #18
  sta bqh
  lda #MN_FR
  sta bq7
  lda #13
  sta bq9
  rts

; MnOrbStep: lit 4 frames it fizzles (+50); it drifts (vx + the cart's vx, vy) and takes the cart within 3
MnOrbStep:
  .a16
  lda sh_x,x
  sta t0
  lda sh_y,x
  sta t1
  lda #5
  sta t2
  phx
  jsl InBeamL
  plx
  bcc @dk
  inc sh_cap,x
  lda sh_cap,x
  cmp #4
  bcc @dk
  stz sh_k,x
  SFX SFX_FIZZ
  phx
  lda #PK_NUM
  sta bqb
  lda sh_y,x
  sec
  sbc #8
  tay
  lda sh_x,x
  tax
  lda #$0050
  jsr MnPts
  lda 1,s
  tax
  lda #6
  sta t0
  ldy sh_y,x
  lda sh_x,x
  tax
  lda #SC_X
  jsl SparksL
  plx
  rts
@dk:
  lda sh_xf,x
  clc
  adc sh_vx,x
  clc
  adc c_vx
  sta t0
  and #$FF
  sta sh_xf,x
  lda t0
  jsr BAsr8
  clc
  adc sh_x,x
  sta sh_x,x
  lda sh_yf,x
  clc
  adc sh_vy,x
  sta t0
  and #1023
  sta sh_yf,x
  lda t0
  jsr BAsr10
  clc
  adc sh_y,x
  sta sh_y,x
  ; the cart (as a ball's, r 3)
  lda c_inv
  bne @out
  lda c_x+1
  sec
  sbc #14+3
  cmp sh_x,x
  bpl @out
  clc
  adc #30+6
  cmp sh_x,x
  bmi @out
  beq @out
  lda c_y
  jsr BAsr6
  sta t0
  sec
  sbc #26+3
  cmp sh_y,x
  bpl @out
  lda t0
  clc
  adc #1
  cmp sh_y,x
  bmi @out
  beq @out
  lda #1
  sta bo_kill
@out:
  lda cam_y+2
  clc
  adc #212+30
  cmp sh_y,x
  bmi @gone
  lda sh_x,x
  sec
  sbc cam_x+2
  cmp #.loword(-30)
  bmi @gone
  cmp #324
  bmi @r
@gone: stz sh_k,x
@r: rts

; MnShotDraw (ShotsDraw): X = the shot (furniture or orb), on the stack's top as ShotsDraw keeps it
MnShotDraw:
  .a16
  .i16
  cmp #5
  bne @f
  lda sh_x,x
  sec
  sbc cam_x+2
  sta bo_ox
  lda sh_y,x
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta bo_oy
  lda frame
  lsr
  lsr
  and #1
  clc
  adc #MN_OB
  pha                        ; (its other blink when this one is not in VRAM yet)
  eor #1
  tay
  pla
  jmp ShPoseOr
@f:
  lda sh_t,x
  bpl :+
  rts
: jsr FnKind
  ; where it will land: the blinking cross and its "!"
  lda sh_g,x
  beq @p
  phx
  lda sh_lx,x
  sec
  sbc cam_x+2
  sta bo_ox
  lda sh_ly,x
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta bo_oy
  lda frame
  lsr
  lsr
  and #1
  clc
  adc bq6
  adc #MN_LM
  pha                        ; (its other blink when this one is not in VRAM yet)
  eor #1
  tay
  pla
  jsr ShPoseOr
  plx
@p:
  ; the piece: lit (every other 2 frames), down (upright, its bump), or turning in the air (0.25 a frame a chair,
  ; 0.12 a wardrobe: 8 turns)
  lda sh_x,x
  sec
  sbc cam_x+2
  sta bo_ox
  lda sh_y,x
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sec
  sbc bq9
  sta bo_oy
  lda bq7
  sta bq8                    ; the pose
  lda sh_g,x
  bne @air
  lda sh_t,x                 ; (its bump the 6 frames after it lands)
  sec
  sbc #44
  cmp #7
  bcs @hot
  asl
  phx
  tax
  lda f:MN_BUMP,x
  plx
  clc
  adc bo_oy
  sta bo_oy
  bra @hot
@air:
  ldy #81
  lda bq6
  beq :+
  ldy #39
: lda sh_t,x
  A8
  sta WRMPYA
  tya
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  clc
  adc #128
  xba
  and #7
  clc
  adc bq7
  sta bq8
@hot:
  lda sh_cap,x
  beq @d
  lda frame
  and #2
  beq @d
  lda bq7
  clc
  adc #8
  sta bq8
@d: phx
  ; (こあ 2026-12-19「16ボスの投げてくる攻撃がチカチカ」: its 8 turns, lit and down, take turns in the boss's VRAM
  ; slots, and a picture not in yet was drawn in part or not at all. Drawn whole or not at all: if not whole, its
  ; pieces are taken back and the last picture drawn whole stands in, at the same place.)
  lda oam_n
  pha
  stz bo_mc
  lda bq8
  jsr ShPose
  pla
  sta t4                     ; (where its pieces start)
  lda 1,s
  tax
  lda bo_mc
  bne :+
  lda bq8
  sta f:ck_lp,x              ; (THE MANOR has no cogs: their per-shot word, here the last picture drawn whole)
  bra @w
: lda t4                     ; (taken back)
  cmp oam_n
  beq :++
  asl
  asl
  tay
  lda #$E000
: sta oam,y
  iny
  iny
  iny
  iny
  inc t4
  ldx t4
  cpx oam_n
  bne :-
  lda 1,s
  tax
: 
.ifdef MISSDBG
  lda f:$7FE810,x            ; (a test build: frames a piece stood in / was not drawn at all)
  inc a
  sta f:$7FE810,x
  lda f:ck_lp,x
  bne :+
  lda f:$7FE820,x
  inc a
  sta f:$7FE820,x
:
.endif
  lda f:ck_lp,x
  beq @w
  jsr ShPose
@w: plx
  ; its lit bar (14 wide) over it: 7 × cap / need
  lda sh_cap,x
  beq @r
  lda bo_oy
  sec
  sbc bq9
  sec
  sbc #6
  sta bo_oy
  lda sh_cap,x
  asl
  asl
  asl
  sec
  sbc sh_cap,x               ; × 7
  ldx bqf
  jsr Div8
  cmp #8
  bcc :+
  lda #7
: clc
  adc #MN_FB
  jmp ShPose
@r: rts

; ---- ManorDraw (drawBoss's house): in front first (the pointer, the door, the windows, the vane, the wheels, the
; dust, the smoke), the house last. bo_ox: its left on screen; its top mn_my + bo_sy, fallen: sinking (30 px in 80
; frames) as it fades
ManorDraw:
  .a16
  .i16
  lda bo_ox
  sta bq6                    ; x
  lda mn_my
  clc
  adc bo_sy
  jsr BAsr4
  clc
  adc #OBJ_TOP
  sta bq7                    ; y
  stz bq8                    ; 1: fallen
  lda bo_on
  cmp #B_DEAD
  bne :+
  inc bq8
  lda bo_t2                  ; (× 3 / 8, to 30)
  asl
  adc bo_t2
  lsr
  lsr
  lsr
  cmp #30
  bcc :+
  lda #30
: ldx bq8
  beq :+
  clc
  adc bq7
  sta bq7
:
  ; the flash (hit, every other 2 frames): OBJ palette 5 for BOSS_FLASH's fourth (the boards pale, the face gone)
  stz bq3
  lda bq8
  bne :+
  lda bo_hit
  beq :+
  lda frame
  and #2
  beq :+
  inc bq3
: lda bq3
  cmp ck_fl
  beq @pal
  sta ck_fl
  lda bq3
  beq :+
  lda #^BOSS_FLASH
  sta t7
  ldx #.loword(BOSS_FLASH)+96
  bra :++
: lda bo_pl+2
  sta t7
  ldx bo_pl
: ldy #32
  lda #208
  jsl CgPush
@pal:
  ; run: entering or running (the wheels spin faster, the dust, the sway)
  stz bq9
  lda bo_st
  cmp #2
  beq :+
  inc bq9
:
  VMARK 50
  ; ---- the pointer and LIGHT IT! at the open window or the open eye, while not lit (every 8 frames)
  lda bq8
  beq @lj7
  jmp @np
@lj7:
  lda #$FFFF
  sta bqa
  lda bo_st
  cmp #2
  beq @pd
  lda mn_wo
  bpl @lj8
  jmp @np
@lj8:
  lda mn_open
  cmp #13
  bcs @lj9
  jmp @np
@lj9:
  lda mn_wo
  asl
  tax
  lda f:MN_WX,x
  clc
  adc bq6
  sec
  sbc #12
  sta bqa
  lda f:MN_WY,x
  clc
  adc bq7
  sta bqb
  bra @pp
@pd: lda bo_t
  cmp #41
  bcc @np
  lda bq6
  clc
  adc #34
  sta bqa
  lda bq7
  clc
  adc #70
  sta bqb
@pp: lda bo_hit
  bne @np
  lda frame
  and #8
  bne :+
  lda #MN_PTR
  jsr BossTouch
  lda #MN_LIT
  jsr BossTouch
  bra @np
: lda bqa
  sta bo_ox
  lda bqb
  sta bo_oy
  lda #MN_PTR
  jsr BossPose
  lda bqa
  sec
  sbc #12
  sta bo_ox
  lda bqb
  sec
  sbc #18
  sta bo_oy
  lda #MN_LIT
  jsr BossPose
@np:
  VMARK 51
  ; ---- the door (dx = x + 38, dy = y + 54): the eye at bay, else the mouth
  lda bo_st
  cmp #2
  beq @lj10
  jmp @mouth
@lj10:
  lda bo_t
  cmp #41
  bcs :+
  jmp @mouth
:
  ; the pupil (lit: 'l'), ±2 towards the cart, 1 low
  lda bq6
  clc
  adc #48
  sta bo_ox
  lda c_x+1
  sec
  sbc cam_x+2
  sec
  sbc bq6
  sec
  sbc #38
  beq :++
  bmi :+
  inc bo_ox
  inc bo_ox
  bra :++
: dec bo_ox
  dec bo_ox
: lda bq7
  clc
  adc #71
  sta bo_oy
  ldy #MN_EP
  lda bq3
  beq :+
  iny
: tya
  jsr BossPose
  ; the white, ringed red every other 4 frames of its wind-up
  lda bq6
  clc
  adc #48
  sta bo_ox
  lda bq7
  clc
  adc #70
  sta bo_oy
  ldy #MN_EW
  lda bo_wind
  beq :+
  lda frame
  and #4
  beq :+
  iny
: tya
  jsr BossPose
  jmp @win
@mouth:
  ; its gape m: winding up min(16, (20 − fw) × 2 + 4), entering 10, else round(2 + |sin(f / 11)| × 3)
  lda mn_fw
  beq @mi
  eor #$FFFF
  sec
  adc #20
  asl
  adc #4
  cmp #16
  bcc @m
  lda #16
  bra @m
@mi: lda #10
  ldx bo_st
  beq @m
  lda frame
  ldy #$03B4
  jsr Ang
  jsr SinA
  ldy #3
  jsr MulF2v
  clc
  adc #2
@m: sta bq0
  ; the piece being wound up shows in it (dx + 10, dy + 16 + fw / 3)
  lda mn_fw
  beq @nf
  ldx mn_fq
  cpx #$FFFF
  beq @nf
  lda bq6
  clc
  adc #48
  sta bo_ox
  lda mn_fw
  ldx #3
  jsr Div8
  clc
  adc bq7
  adc #70
  sta bo_oy
  ldx mn_fq
  ldy #MN_FC
  lda sh_c,x
  beq :+
  ldy #MN_FR
: tya
  jsr BossPose
@nf:
  lda bq0
  cmp #7
  bcs :+
  sec
  sbc #2
  bra :++
: lsr
  inc a
: clc
  adc #MN_DM
  sta bq0
  lda bq6
  clc
  adc #38
  sta bo_ox
  lda bq7
  clc
  adc #54
  sta bo_oy
  lda bq0
  jsr BossPose
@win:
  VMARK 52
  ; ---- the windows: broken, open (its ghost, lit; the capture bar; the shutters thrown back), or shut (one
  ; blinking 'm' every 16 frames)
  lda frame
  lsr
  lsr
  lsr
  lsr
  ldx #3
  jsr Div8
  stx bqc                    ; the blinking one
  ldx #0
@w: phx
  lda f:MN_WX,x
  clc
  adc bq6
  sta bo_ox
  sta bqd
  lda f:MN_WY,x
  clc
  adc bq7
  sta bo_oy
  lda mn_win
  and f:BIT_3,x
  bne @wh
  lda bq8                    ; (broken: its pane's cracks are in palette A, which does not fade)
  beq :+
  lda bo_t2
  cmp #45
  bcs @wn
: lda #MN_PX
  jsr BossPose
  bra @wn
@wh: txa
  lsr
  cmp mn_wo
  bne @ws
  lda bo_st
  cmp #1
  bne @ws
  lda bo_oy
  pha
  ; the capture bar (y + 10) … its light × 8 / 75
  lda f:mn_wc,x
  asl
  asl
  asl
  ldx #75
  jsr Div8
  cmp #9
  bcc :+
  lda #8
: clc
  adc #MN_CB
  jsr BossPose
  pla
  sta bo_oy
  ldy #MN_PO
  lda bo_hit
  beq :+
  ldy #MN_PH
: tya
  jsr BossPose
  lda 1,s
  cmp #4
  bcs @wn
  lda #MN_SU
  jsr BossPose
  lda bqd
  clc
  adc #25
  sta bo_ox
  lda #MN_SU
  jsr BossPose
  bra @wn
@ws: lda 1,s
  lsr
  cmp bqc
  bne @wn
  lda #MN_PB
  jsr BossPose
@wn: plx
  inx
  inx
  cpx #6
  beq @lj11
  jmp @w
@lj11:
  VMARK 53
  ; ---- the vane's rooster (x + 48, y − 8 + wob), swinging round(sin(f / 23) × 2); wob = round(sin(f / 4) × 1.5)
  ; while it runs
  stz bqa                    ; wob (whole px)
  stz bqh                    ; sin(f / 4) × 256
  lda bq9
  beq @nw
  lda frame
  ldy #$0A30
  jsr Ang
  jsr SinA
  sta bqh
  clc                        ; the roof's 3 steps (round(s) + 1: wob −1.5, 0, 1.5) and the vane with them:
  adc #128                   ; Math.round(wob) = −1, 0, 2
  jsr BAsr8
  cmp #1
  bne :+
  inc a
: sta bqa
@nw: lda frame
  ldy #$01C6
  jsr Ang
  jsr SinA
  asl
  clc
  adc #128
  jsr BAsr8
  clc
  adc #MN_VN+2
  pha
  lda bq6
  clc
  adc #48
  sta bo_ox
  lda bq7
  sec
  sbc #8
  clc
  adc bqa
  sta bo_oy
  pla
  jsr BossPose
  VMARK 54
  ; ---- the wheels (x + 18, x + 78; y + 90): turning a quarter in 8 steps (f / 3 running, f / 5 at bay), here every
  ; other step (its pieces stay in VRAM: a step a frame would load more than the NMI takes), the dust behind them
  ; while it runs (every third of its 15 steps, kept in VRAM too)
  lda frame                  ; (BossTouch acts every 8 frames)
  and #7
  bne @nt
  ldy #0
: phy
  tya
  clc
  adc #MN_WH
  jsr BossTouch
  pla
  inc a
  inc a
  tay
  cpy #8
  bne :-
  ldy #0
: phy
  tya
  clc
  adc #MN_DU
  jsr BossTouch
  pla
  clc
  adc #3
  tay
  cpy #15
  bne :-
@nt:
  lda frame
  ldy #261
  ldx bq9
  beq :+
  ldy #435
: jsr Mul8u
  and #6
  clc
  adc #MN_WH
  sta bq0
  ldy #18
@wl: phy
  tya
  clc
  adc bq6
  sta bo_ox
  sta bqd
  lda bq7
  clc
  adc #90
  sta bo_oy
  lda bq0
  jsr BossPose
  lda bq9                    ; (the dust: one wheel's a frame, the lines the cart shares are short of sprites)
  beq :+
  lda bq8
  bne :+
  lda 1,s                    ; (18 / 78: bit 2)
  lsr
  lsr
  eor frame
  and #1
  beq :+
  lda frame
  clc
  adc bqd
  ldx #15
  jsr Div8
  txa
  ldx #3
  jsr Div8
  sta bqa
  asl
  adc bqa
  clc
  adc #MN_DU
  jsr BossPose
: ply
  cpy #78
  beq :+
  ldy #78
  bra @wl
:
  VMARK 55
  ; ---- the smoke: 4 puffs rising from the chimney (x + 70, y − 6), drifting back 0.9 a frame running (0.3 at bay)
  lda bq8
  bne @body
  lda frame                  ; (frame mod 48 once; the puffs are 12 apart)
  ldx #48
  jsr Div8
  stx bqb
  ldy #0
@sm: phy
  lda bqb                    ; t
  cpy #0
  beq :+
  clc
  adc #12
  cmp #48
  bcc :+
  sbc #48
: sta bqb
  lsr
  lsr
  ldx bq9
  beq :+
  clc
  adc #12
: clc
  adc #MN_SM
  sta bq0
  lda bqb                    ; drift: t × 0.9 / 0.3
  ldy #230
  ldx bq9
  bne :+
  ldy #77
: jsr Mul8u
  eor #$FFFF
  sec
  adc bq6
  clc
  adc #70
  sta bo_ox
  lda bqb
  lsr
  eor #$FFFF
  sec
  adc bq7
  sec
  sbc #6
  sta bo_oy
  lda bq0
  jsr BossPose
  pla
  clc
  adc #12
  tay
  cpy #48
  bne @sm
@body:
  VMARK 56
  ; ---- the house: its roof swaying round(sin(f / 4)) + 1 (3 steps: each step loads a dozen cells) while it runs; at
  ; bay its door open after 40 frames
  ldy #1
  lda bq9
  bne :+
  lda bo_t
  cmp #41
  bcc @bp
  ldy #MN_WD
  bra @bp
:
  lda bq8
  bne :+
  lda bqh
  clc
  adc #128
  jsr BAsr8
  inc a
  tay
  bra @bp
: ldy #1
@bp: lda bq6
  sta bo_ox
  lda bq7
  sta bo_oy
  lda bq3
  beq :+
  lda #$0200
: sta bo_fo
  tya
  jsr BodyPose
  jsr BodyDraw
  VMARK 57
  stz bo_fo
  lda bo_pp
  sta p1
  lda bo_pp+2
  sta p1+2
  rts

; MulF2v: A = sin × 256 (signed), Y = n → A = round(|A| × n / 256) (0 …)
MulF2v:
  .a16
  bpl :+
  eor #$FFFF
  inc a
: phx
  A8
  sta WRMPYA                 ; (|sin| ≤ 256: 256 → 255)
  xba
  beq :+
  lda #255
  sta WRMPYA
: tya
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  clc
  adc #128
  xba
  and #$FF
  plx
  rts

; Mul8u: A = f (low byte), Y = k (8.8 below 2) → A = (f × k) >> 8
Mul8u:
  .a16
  and #$FF
  sta bqi
  A8
  sta WRMPYA
  tya
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYH
  and #$FF
  cpy #256
  bcc :+
  clc
  adc bqi
: rts
