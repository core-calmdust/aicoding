; GHOST TRAIN (SFC) — the rest of the ghosts and the stages' hazards (game.js spawnWave / stepGhosts / stepShots /
; drawGhost / drawShot): the peeker, the balloon, the splasher, the comet, the sitter, the dangler; the cog (stage 7),
; the firework shells and their embers (stage 11), the hands (stage 13). And the ghosts' sprite tiles: every kind a
; stage has, loaded at its start (claude/sfc-ghost-spec.md §15). Bank CODE2 (DB = $80); ghost.s calls in with jsl.

GK_SPLASH = 5
GK_COMET = 6
GK_FRAME = 7
GK_SPIDER = 8
GK_COG = 9
GK_SHELL = 10
GK_HAND = 11
; the hazards (hz_k)
HZ_COG = 1
HZ_SHELL = 2
HZ_EMBER = 3
HZ_HAND = 4
HZ_N = 9
; the tiles' runs (GP_RUN): the ghosts' pool (the first 5: theirs for good), then what a boss takes at its start
GP_LOW = 5
GP_DYN = 8                   ; (the run a stage with cogs or hands keeps for their turning pictures: 480-495, 496-511)
DY_TILE0 = 480
PRIO3 = $3000

.segment "HIBSS"
gx_base: .res 12*2           ; the first tile of each kind's extras (0: none)
gp_r: .res 2                 ; the loader: the run, the piece in it
gp_p: .res 2
gl_md: .res 2                ; 0: load (forced blank), 1: again after a stage card (only what is out of the pool)
gl_rp: .res 2                ; the reload after a card: the next kind's place in GK_ORDER + 1 (0: none)
gl_rm: .res 2                ; the radii whose ring is placed (bits)
gl_dyn: .res 2               ; 1: the stage has cogs, hands or splashers (GP_DYN is their turning pictures')
gl_hi: .res 2                ; 1: the runs past the pool are the ghosts' (0 once a boss took them, or a tally)
gl_o: .res 2                 ; the order's offset
dy_cur: .res 2*2             ; per turning buffer the frame (its record's low word) in it, $FFFF none
dy_own: .res 2*2             ; its owner: a hazard × 2, or $100 + a ghost × 2; $FFFF free
dy_use: .res 2*2             ; shown this frame (EnDrawBegin frees the others)
gx_hiok: .res 2              ; this frame the tiles past the pool may be shown
gx_cnt: .res 2               ; the pieces of the frame GxPut drew last (GxAgain)
hz_k: .res HZ_N*2
hz_t: .res HZ_N*2
hz_x: .res HZ_N*2
hz_xf: .res HZ_N*2
hz_y: .res HZ_N*2            ; 10.6
hz_vx: .res HZ_N*2           ; 8.8
hz_vy: .res HZ_N*2           ; 1/256
hz_cap: .res HZ_N*2
hz_a: .res HZ_N*2            ; shell: its colour (0-3: p m x C); ember: colour | spark phase << 8; hand: its phase (x % 3);
                             ; cog: its turn (8.8 of the 8 pictures)
hz_b: .res HZ_N*2            ; shell: the rail's y (px); ember: its tail's dx
hz_c: .res HZ_N*2            ; shell: its start y (px); ember: the rail under it (px, $7FFF none)
hz_q: .res 2*2               ; cogs, shells waiting to be thrown; frames they have waited
hz_qt: .res 2*2

.segment "CODE2"

; the runs: first tile, pieces
GP_RUN:
  .word 128, 8, 160, 8, 192, 8, 224, 8, 256, 8
  .word 390, 5, 416, 8, 448, 8, 480, 8
  .word OT_STELLA+STELLA_MAXP*2, 8-STELLA_MAXP, OT_CART+CART_MAXP*2, 8-CART_MAXP, OT_ARM+ARM_MAXP*2, 8-ARM_MAXP
GP_NRUN = 12
; (a set's tile t sits at piece t >> 2, then + 0, 1, 16, 17 by t & 3: tools/gx.js writes it so)

; ======================================================================================================================
; loading (GhostLoad: forced blank)
GxLoad:
  AI16
  ldx #0
  lda #0
: sta f:gx_base,x
  inx
  inx
  cpx #24
  bne :-
  ldx #0
: lda #$FFFF
  sta f:dy_cur,x
  sta f:dy_own,x
  lda #0
  sta f:hz_q,x
  inx
  inx
  cpx #4
  bne :-
  ldx #0
: lda #0
  sta f:hz_k,x
  inx
  inx
  cpx #HZ_N*2
  bne :-
  lda #0
  sta f:gl_rp
  sta f:gl_md
  lda #1
  sta f:gl_hi
  ; the stage's order: cogs or hands keep GP_DYN for their pictures
  lda stage
  asl
  sta t0
  asl
  asl
  asl
  sec
  sbc t0                     ; × 14
  pha
  lda stage
  cmp #16                    ; (the bonus stage: its own row 32, the lessons 33-42 (stage + 16), no peekaboo added)
  bcc :+
  pla
  clc
  adc #16*14
  pha
  bra :++
: lda f:gm
  cmp #GM_ARCADE
  bne :+
  pla
  clc
  adc #16*14                 ; (ARCADE: the order with its peekaboo, pack.js)
  pha
: pla
  sta f:gl_o
  tax
  lda #0
  sta f:gl_dyn
@dk: inx
  lda f:GK_ORDER,x
  and #$FF
  cmp #$FF
  beq @dd
  cmp #GK_COG
  beq :+
  cmp #GK_SPLASH
  beq :+
  cmp #GK_HAND
  bne @dk
: lda #1
  sta f:gl_dyn
@dd:
  jsr OrderAll
  rtl

; OrderAll: every kind of the order, from the first run (s_keep: the pool's pieces after the boss's own kinds)
OrderAll:
  .a16
  jsr GpReset
  stz s_next
  stz s_keep
  lda f:gl_o
  tax
  lda f:GK_ORDER,x
  and #$FF
  sta bq7                    ; kept kinds
  stz bq6
@k: lda bq6
  cmp bq7
  bne :+
  lda s_next
  sta s_keep
: lda f:gl_o
  clc
  adc bq6
  tax
  lda f:GK_ORDER+1,x
  and #$FF
  cmp #$FF
  beq @e
  jsr LoadKind
  inc bq6
  bra @k
@e: rts

GpReset:
  .a16
  lda #0
  sta f:gp_r
  sta f:gp_p
  sta f:gl_rm
  rts

; Alloc: A = pieces in a row → A = the first one's tile (carry clear), carry set: no room
Alloc:
  .a16
  sta bq0
@r: lda f:gp_r
  cmp #GP_NRUN
  bcs @no
  cmp #GP_DYN
  bne :+
  lda f:gl_dyn
  bne @nx
: lda f:gp_r
  asl
  asl
  tax
  lda f:gp_p
  clc
  adc bq0
  cmp f:GP_RUN+2,x
  beq @ok
  bcc @ok
@nx: lda f:gp_r
  inc a
  sta f:gp_r
  lda #0
  sta f:gp_p
  bra @r
@ok: lda f:gp_p
  asl
  clc
  adc f:GP_RUN,x
  pha
  lda f:gp_p
  clc
  adc bq0
  sta f:gp_p
  lda f:gl_md                ; (the pool's pieces used, for boss.s PoolSlots; the same again after a card)
  bne :+
  lda f:gp_r
  cmp #GP_LOW
  bcs :+
  asl
  asl
  asl
  clc
  adc f:gp_p
  sta s_next
: pla
  clc
  rts
@no: sec
  rts

; Up: A = the tile p0's frame goes to → sent (loading: now; again after a card: only out of the pool)
Up:
  .a16
  pha
  lda f:gl_md
  beq @go
  lda 1,s
  cmp #128
  bcc @go
  cmp #288
  bcs @go
  pla
  rts
@go: pla
  jsl FrameUpload
  lda f:gl_md
  bne :+
  jsl VqFlush
: rts

; LoadKind: A = a kind: its six faces (0-8), its ring's quadrants, its extras
LoadKind:
  .a16
  sta bq1
  cmp #9
  bcc :+
  jmp @ex
: asl
  sta bq2
  asl
  adc bq2
  sta bq2                    ; kind × 6
  stz bq3
@f: lda bq2
  clc
  adc bq3
  sta bq4
  tax
  lda f:TAB_GFR,x
  and #$FF
  sta bq5
  lda bq3                    ; (the same frame as the one before: its tiles)
  beq :+
  lda f:TAB_GFR-1,x
  and #$FF
  cmp bq5
  bne :+
  lda bq4
  asl
  tax
  lda g_tile-2,x
  sta g_tile,x
  bra @fn
: lda bq5
  ldx #.loword(SPR_GHOSTS)
  ldy #^SPR_GHOSTS
  sty t7
  jsl FramePtr
  lda [p0]
  and #$FF
  jsr Alloc
  bcc :+
  lda #0
: pha
  lda bq4
  asl
  tax
  pla
  sta g_tile,x
  beq @fn
  jsr Up
@fn: inc bq3
  lda bq3
  cmp #6
  bne @f
  ; the ring of its radius, once
  lda bq1
  asl
  tax
  lda K_RING,x
  sta bq3                    ; radius
  jsr Bit1
  sta bq4
  lda f:gl_rm
  and bq4
  bne @ex
  lda f:gl_rm
  ora bq4
  sta f:gl_rm
  lda #4
  jsr Alloc
  bcc :+
  lda #0
: pha
  lda bq3
  asl
  tax
  pla
  sta ring_full,x
  beq @ex
  stz bq4                    ; quadrant
@q: lda f:gl_md              ; (again after a card: the pool's own are back already)
  beq :+
  lda bq3
  asl
  tax
  lda ring_full,x
  cmp #288
  bcc @qn
: lda bq3                    ; piece ((r × 4 + q) × 6 + 5) × 128
  asl
  asl
  clc
  adc bq4
  sta t0
  asl
  adc t0
  asl
  adc #5
  xba
  lsr
  clc
  adc #.loword(RING_PCS)
  sta t3
  lda bq3
  asl
  tax
  lda bq4
  asl
  clc
  adc ring_full,x
  jsl RingUpL
  lda f:gl_md
  bne @qn
  jsl VqFlush
@qn: inc bq4
  lda bq4
  cmp #4
  bne @q
@ex:
  ; the extras' tiles
  lda bq1
  asl
  adc bq1
  tax
  lda f:GX_SETS,x
  sta p0
  lda f:GX_SETS+1,x
  sta p0+1
  ora p0
  beq @d
  lda [p0]
  and #$FF
  jsr Alloc
  bcc :+
  lda #0
: pha
  lda bq1
  asl
  tax
  pla
  sta f:gx_base,x
  beq @d
  jsr Up
@d: rts

; EnReset (SpawnAt): no hazards, none waiting
EnReset:
  AI16
  ldx #0
  lda #0
: sta f:hz_k,x
  inx
  inx
  cpx #HZ_N*2
  bne :-
  sta f:hz_q
  sta f:hz_q+2
  sta f:d_apk                ; (ARCADE's peekaboo waiting near a BIG JUMP: gone with the miss; mode.s)
  rtl

; GxCardEnd (CardEnd2): the card borrowed the tiles past the pool: load them again over the next frames
GxCardEnd:
  AI16
  lda #1
  sta f:gl_rp
  lda #$FFFF
  sta f:dy_cur
  sta f:dy_cur+2
  rtl

; GxFrame (each frame, after the uploads): a kind of the reload a frame, when the queue is short
GxFrame:
  AI16
  lda f:gl_rp
  bne :+
@r: rtl
: lda card_on
  ora card_rst
  bne @r
  lda bo_on
  beq :+
  lda #0
  sta f:gl_rp
  rtl
: lda vq_n
  cmp #8
  bcs @r
  lda vq_bytes
  cmp #800
  bcs @r
  lda #1
  sta f:gl_md
  lda f:gl_rp
  cmp #1
  bne :+
  jsr GpReset                ; (the same places as at the start: the same order)
: lda f:gl_rp
  dec a
  sta bq6
  lda f:gl_o
  tax
  lda f:gl_o
  clc
  adc bq6
  tax
  lda f:GK_ORDER+1,x
  and #$FF
  cmp #$FF
  bne :+
  lda #0
  sta f:gl_rp
  sta f:gl_md
  rtl
: jsr LoadKind
  lda f:gl_rp
  inc a
  sta f:gl_rp
  lda #0
  sta f:gl_md
  rtl

; EnBoss (BossStart): the runs past the pool are the boss's now: the kinds there leave (none should be about)
EnBoss:
  .a16
  lda #0
  sta f:gl_hi
  sta f:gl_rp
  ldx #0
@g: lda g_st,x
  beq @n
  lda g_k,x
  asl
  sta t0
  asl
  adc t0
  asl
  tay                        ; (kind × 6) × 2
  lda g_tile,y
  jsr InPool
  bcc @z
  lda g_k,x
  cmp #3
  bcc @n
  asl
  phx
  tax
  lda f:gx_base,x
  plx
  jsr InPool
  bcs @n
@z: stz g_st,x
@n: inx
  inx
  cpx #MAXG*2
  bne @g
  ; their tiles: gone
  ldx #0
@t: lda g_tile,x
  jsr InPool
  bcs :+
  stz g_tile,x
: inx
  inx
  cpx #9*6*2
  bne @t
  ldx #0
@x: lda f:gx_base,x
  jsr InPool
  bcs :+
  lda #0
  sta f:gx_base,x
: inx
  inx
  cpx #24
  bne @x
  ; the stage's hazards: none while the boss is about (its own cogs are its shots); the turning buffers are its text's
  ldx #0
  lda #0
: sta f:hz_k,x
  inx
  inx
  cpx #HZ_N*2
  bne :-
  sta f:hz_q
  sta f:hz_q+2
  lda #$FFFF
  sta f:dy_own
  sta f:dy_own+2
  rts
; InPool: A = a tile → carry set if in the pool (128-287) or 0
InPool:
  .a16
  cmp #0
  beq @y
  cmp #128
  bcc @n
  cmp #288
  bcs @n
@y: sec
  rts
@n: clc
  rts

; ======================================================================================================================
; spawning (Spawn: t5 = the kind, t6 = the wave's record)
EnSpawn:
  AI16
  lda t5
  cmp #GK_COG
  bcc :+
  jmp HzWave
: jsl GFreeL
  bcc :+
  rtl
: lda t5
  cmp #GK_PEEK
  bne @bal
  ; the peeker: at the right edge, the wave's y
  lda cam_x+2
  clc
  adc #SPAWN_X
  sta g_x,x
  jsr WvY
  sta g_y,x
  sta g_by,x
  rtl
@bal:
  cmp #GK_BAL
  bne @spl
  ; the balloon: comes down from over the top at 174 + dx on the screen (the browser's 210)
  jsr WvA
  clc
  adc #174
  sta g_pk,x
  clc
  adc cam_x+2
  sta g_x,x
  lda cam_y+2
  sec
  sbc #46
  jsr BAsl6
  sta g_y,x
  lda #GST_DOWN
  sta g_st,x
  rtl
@spl:
  cmp #GK_SPLASH
  bne @com
  ; the splasher: under the lowest rail at 214 (the browser's 250), 40 down; it leaps h (62) over that rail
  lda cam_x+2
  clc
  adc #214
  sta g_x,x
  sta bq8
  phx
  jsr RailLow
  plx
  sta t0
  clc
  adc #40
  jsr BAsl6
  sta g_y,x
  sta g_by,x
  jsr WvA
  bne :+
  lda #62
: eor #$FFFF
  sec
  adc t0
  sta g_pk,x                 ; the peak (px)
  stz g_fix,x                ; (0: waiting)
  rtl
@com:
  cmp #GK_COMET
  bne @frm
  ; the comet: from the right (the browser's cam + 340), down-left at 2.1 and dy (0.45)
  lda cam_x+2
  clc
  adc #304
  sta g_x,x
  jsr WvY
  sta g_y,x
  jsr WvA
  bne :+
  lda #115
: jsl SpMulL                 ; (× spd(): mode.s)
  sta g_vy,x
  rtl
@frm:
  cmp #GK_FRAME
  bne @spd
  ; the sitter: in its portrait at 254 + dx (the browser's 290), the wave's y
  jsr WvA
  clc
  adc #254
  adc cam_x+2
  sta g_x,x
  sta g_pk,x
  jsr WvY
  sta g_y,x
  sta g_by,x
  rtl
@spd:
  ; the dangler: from over the top at 264 (the browser's 300) down to 62 over the rail under it, thread from 46 up
  lda cam_x+2
  clc
  adc #264
  sta g_x,x
  sta bq8
  lda cam_y+2
  sec
  sbc #56
  sta bqd
  phx
  jsr RailBelow
  plx
  bcc :+
  lda cam_y+2
  clc
  adc #144
: sta g_pk,x                 ; the rail (px)
  lda cam_y+2
  sec
  sbc #24
  jsr BAsl6
  sta g_y,x
  lda cam_y+2
  sec
  sbc #46
  sta g_by,x                 ; the thread's top (px)
  ldy t6                     ; its phase (flags >> 1)
  iny
  iny
  iny
  iny
  iny
  iny
  iny
  lda [waves_p],y
  and #$FE
  lsr
  sta g_ang,x
  rtl

; the wave's y (10.6) and a
WvY:
  .a16
  ldy t6
  iny
  iny
  iny
  lda [waves_p],y
  jmp BAsl6
WvA:
  .a16
  ldy t6
  iny
  iny
  iny
  iny
  iny
  lda [waves_p],y
  rts

; RailLow: bq8 = x → A = the lowest rail's y there (px), or the camera's + 144
RailLow:
  .a16
  lda #$8000
  sta bqe
  ldx #0
  lda n_rails
  sta bqf
@r: lda bq8
  cmp rails,x
  bmi @n
  cmp rails+2,x
  bpl @n
  jsr RailY
  cmp bqe
  bmi @n
  sta bqe
@n: txa
  clc
  adc #RAIL_SZ
  tax
  dec bqf
  bne @r
  lda bqe
  cmp #$8000
  bne :+
  lda cam_y+2
  clc
  adc #144
: rts

; ======================================================================================================================
; a step (stepGhosts): X = the ghost

; EnWait: the splasher under the water (before the light: it cannot be lit or hit there) → it leaps when its time
; comes (70 frames) or when the cart, riding on, would be under its peak as it tops out
EnWait:
  AI16
  lda g_t,x
  cmp #70
  bcs @go
  cmp #24
  bcs :+
@r: rtl
: ; T = √(20 (y − peak)) frames to the top; leap when x − C.x ≤ (C.vx + 0.55) T
  lda g_y,x
  jsr BAsr6
  sec
  sbc g_pk,x
  jsr Mul20
  jsr Sqrt16
  sta bq0
  lda c_vx
  clc
  adc #141
  bpl :+
  lda #0
: ldy bq0
  jsr MulF2W
  sta bq1
  lda g_x,x
  sec
  sbc c_x+1
  bmi @go
  cmp bq1
  beq @go
  bcs @r
@go:
  SFX SFX_BOING
  ; on a rail the cart may ride a higher one: the same height over the cart
  lda c_rail
  cmp #$FFFF
  beq :+
  lda g_by,x
  jsr BAsr6
  sec
  sbc #40
  sec
  sbc g_pk,x                 ; h
  sta t0
  lda c_y
  jsr BAsr6
  sec
  sbc t0
  cmp g_pk,x
  bpl :+
  sta g_pk,x
: ; tu × 16 = √(5120 (y − peak)); vy = −0.1 tu; vx = (C.x + 2 + C.vx tu − x) / tu, −2 … 0.4
  lda g_y,x
  jsr BAsr6
  sec
  sbc g_pk,x
  bpl :+
  lda #1
: jsr Sqrt5120
  sta bq0                    ; tu × 16
  sta t0
  asl
  asl
  asl
  asl
  asl                        ; × 32
  clc
  adc t0
  adc t0
  adc t0                     ; (× 35)
  sta t1
  lda t0
  asl
  asl
  asl
  asl                        ; × 16
  clc
  adc t1                     ; × 51 (unsigned: tu16 ≤ ~720)
  lsr
  lsr
  lsr
  lsr
  lsr                        ; × 51 / 32 = 1.6 tu16 (vy in 1/256 px)
  eor #$FFFF
  inc a
  sta g_vy,x
  lda bq0
  lsr
  lsr
  lsr
  lsr
  bne :+
  inc a
: sta bq7                    ; tu (whole frames, ≥ 1)
  ; dx = C.x + 2 − x + C.vx × tu / 256
  lda c_vx
  ldy bq7
  jsr MulF2W
  clc
  adc c_x+1
  adc #2
  sec
  sbc g_x,x
  sta bq1
  ; vx = dx × 256 / tu, clamped −2 … 0.4: q = |dx| × 128 / tu (≤ 256), then × 2
  bpl :+
  eor #$FFFF
  inc a
: cmp #256
  bcc :+
  lda #255
: xba
  lsr                        ; × 128
  phx
  ldx bq7
  jsr Div8
  plx
  cmp #257
  bcc :+
  lda #256
: asl
  ldy bq1
  bpl :+
  eor #$FFFF
  inc a
: cmp #.loword(-512)
  bpl :+
  lda #.loword(-512)
: cmp #103
  bmi :+
  lda #102
: sta g_ang,x                ; vx (8.8)
  lda #1
  sta g_fix,x
  ; a splash
  phx
  lda #8
  sta t0
  lda g_y,x
  jsr BAsr6
  sec
  sbc #30
  tay
  lda g_x,x
  tax
  lda #SC_X
  jsl SparksL
  plx
  rtl

; EnMove: X = a ghost of kind 3-8 out of the light → carry set if it is gone
EnMove:
  AI16
  lda g_k,x
  cmp #GK_PEEK
  bne @bal
  ; the peeker: homes in on the cart (0.55, and 0.1 back) while it is ahead of it; past it, drifts back (0.4)
  lda c_x+1
  sec
  sbc #10
  cmp g_x,x
  bmi :+
  lda #102
  jsr ESubX
  clc
  rtl
: lda c_x+1
  clc
  adc #4
  sec
  sbc g_x,x
  sta bq0                    ; dx
  lda c_y
  sec
  sbc g_y,x
  jsr BAsr6
  sec
  sbc #18
  sta bq1                    ; dy
  jsr Norm                   ; bq2, bq3 = 141 × (dx, dy) / d
  lda bq3
  jsl SpMulL                 ; (× spd(): mode.s)
  sta bq3
  lda bq2
  jsl SpMulL
  sec
  sbc #26
  jsr EAddX
  lda bq3
  jsr BAsr2s
  clc
  adc g_y,x
  sta g_y,x
  clc
  rtl
@bal:
  cmp #GK_BAL
  bne @spl
  lda g_st,x
  cmp #GST_DOWN
  bne @fl
  ; coming down (1.1) with the screen, to 26 over the rail under it, or to the camera's + 134
  lda g_pk,x
  clc
  adc cam_x+2
  sta g_x,x
  lda g_y,x
  clc
  adc f:SV+SV_BALD
  sta g_y,x
  lda g_x,x
  sta bq8
  lda g_y,x
  jsr BAsr6
  sta bqd
  phx
  jsr RailBelow
  plx
  bcs :+
  sec
  sbc #26
  bra :++
: lda cam_y+2
  clc
  adc #134
: jsr BAsl6
  cmp g_y,x
  beq :+
  bpl @r
: jsr BalFloat
@r: clc
  rtl
@fl: ; floating: back at 0.35, bobbing 5 (t / 22)
  lda f:SV+SV_BALF
  jsr ESubX
  lda g_ang,x
  clc
  adc #474
  sta g_ang,x
  lda #5
  jsr EBob
  clc
  rtl
@spl:
  cmp #GK_SPLASH
  bne @com
  ; in the air: its leap (gravity 0.1); gone when it falls back to 30 over the water
  lda g_ang,x
  jsr EAddX
  lda g_vy,x
  jsr BAsr2s
  clc
  adc g_y,x
  sta g_y,x
  lda g_vy,x
  clc
  adc #26
  sta g_vy,x
  bmi @sr
  beq @sr
  lda g_by,x
  sec
  sbc #30*64
  cmp g_y,x
  bpl @sr
  phx
  lda #8
  sta t0
  lda g_y,x
  jsr BAsr6
  tay
  lda g_x,x
  tax
  lda #SC_X
  jsl SparksL
  plx
  stz g_st,x
  sec
  rtl
@sr: clc
  rtl
@com:
  cmp #GK_COMET
  bne @frm
  ; across the sky: 2.1 back, vy down; gone past the left edge (30) or under the screen
  lda f:SV+SV_COMET
  jsr ESubX
  lda g_vy,x
  jsr BAsr2s
  clc
  adc g_y,x
  sta g_y,x
  lda g_x,x
  sec
  sbc cam_x+2
  cmp #.loword(-66)
  bmi @gone
  lda g_y,x
  jsr BAsr6
  sec
  sbc cam_y+2
  cmp #216
  bpl @gone
  clc
  rtl
@gone:
  stz g_st,x
  sec
  rtl
@frm:
  cmp #GK_FRAME
  beq :+
  jmp @spd
: lda g_fix,x
  bne @fly
  lda g_t,x
  cmp #50
  bcs :+
  clc
  rtl
: SFX SFX_SPIT
  jsr FrameGo
  clc
  rtl
@fly:
  ; out of its frame: back at 1.05, a dip of sin(π q) to yd over 80 frames, then up (0.4); clear of the cart's roof
  lda g_ang,x
  inc a
  sta g_ang,x
  lda f:SV+SV_FRAME
  jsr ESubX
  lda g_ang,x
  cmp #80
  bcs @up
  ; sin(π t2 / 80): 256 steps a turn → index t2 × 1.6 = t2 × 205 / 128
  A8
  sta WRMPYA
  lda #205
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYL
  asl
  xba
  and #$FF                   ; × 205 / 128
  jsr SinA                   ; × 256, 0 … 256
  lsr                        ; 0 … 128
  cmp #128
  bcc :+
  lda #127
: sta t0
  lda g_vy,x                 ; yd − y0 (10.6)
  sec
  sbc g_pn,x
  A8
  sta M7A
  xba
  sta M7A
  lda t0
  sta M7B
  A16
  lda MPYL+1                 ; × s / 256 (s is sin × 128)
  asl                        ; × 2 → × sin
  clc
  adc g_pn,x
  sta g_y,x
  bra @roof
@up: sec
  sbc #80
  sta t0
  asl
  asl
  adc t0                     ; × 5
  asl
  asl
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0                     ; × 26 (0.4 × 64 = 25.6)
  eor #$FFFF
  sec
  adc g_pn,x
  sta g_y,x
@roof:
  lda g_x,x
  sec
  sbc c_x+1
  bpl :+
  eor #$FFFF
  inc a
: cmp #44
  bcs :+
  lda c_y
  sec
  sbc #40*64
  cmp g_y,x
  bpl :+
  sta g_y,x
: clc
  rtl
@spd:
  ; the dangler: down 2 a frame to its perch (62 over the rail), then the yo-yo (140 frames: down to the rail and up)
  lda g_pk,x
  sec
  sbc #62
  jsr BAsl6
  sta bq0                    ; hy
  lda g_fix,x
  bne @yo
  lda g_y,x
  clc
  adc #128
  cmp bq0
  bmi :+
  lda g_t,x
  sec
  sbc g_ang,x
  sta g_ang,x                ; t0 = t − ph
  lda #1
  sta g_fix,x
  lda bq0
: sta g_y,x
  clc
  rtl
@yo: lda g_t,x
  sec
  sbc g_ang,x
  bpl :+
  clc
  adc #140
: phx
  ldx #140
  jsr Div8
  txa                        ; (t − t0) % 140
  asl
  tax
  lda f:TAB_SPID,x
  plx
  clc
  adc bq0
  sta g_y,x
  clc
  rtl

; BalFloat: X = a balloon → floating from here (its bob from t / 22)
BalFloat:
  .a16
  lda #GST_MOVE
  sta g_st,x
  lda g_y,x
  sta g_by,x
  lda g_t,x                  ; ang = t × 474
  sta t0
  xba
  and #$FF00
  asl                        ; × 512
  sta t1
  lda t0
  asl
  asl
  asl
  asl
  asl                        ; × 32
  clc
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0                     ; × 38
  eor #$FFFF
  sec
  adc t1
  sta g_ang,x
  rts
EnBalLit:                    ; (GhostStep: a balloon lit as it comes down floats from there)
  AI16
  jsr BalFloat
  rtl

; FrameGo: the sitter leaves its frame: its dip's bottom yd from the rail under 40 frames on (rail − 44, or 40
; down), only 0.35 of that near a broken rail (there or on the cart's way, or the cart in the air); never above it
FrameGo:
  .a16
  lda #1
  sta g_fix,x
  stz g_ang,x
  lda g_y,x
  sta g_pn,x                 ; y0
  lda f:SV+SV_FRAME          ; 40 × 1.05 × spd(): SV_FRAME (8.8) × 40 / 256
  asl
  asl
  clc
  adc f:SV+SV_FRAME
  lsr
  lsr
  lsr
  lsr
  lsr                        ; × 5 / 32
  sta bq8
  lda g_x,x
  sec
  sbc bq8
  sta bq8
  sta bqx
  lda g_y,x
  jsr BAsr6
  sta bqd
  sta bqy
  phx
  jsr RailBelow
  plx
  bcs :+
  sec
  sbc #44
  bra :++
: lda bqy
  clc
  adc #40
: jsr BAsl6
  sta g_vy,x                 ; yd
  ; shallow near a gap
  phx
  lda bqx
  sec
  sbc #70
  sta bqf
  lda bqx
  clc
  adc #70
  sta bqe
  jsr GapsClear
  bcc @sh
  lda c_rail
  cmp #$FFFF
  beq @sh
  lda #10
  jsr PathAt
  sec
  sbc #40
  sta bqf
  lda #89
  jsr PathAt
  clc
  adc #40
  sta bqe
  jsr GapsClear
  bcs @ok
@sh: plx
  lda g_vy,x                 ; y + (yd − y) × 0.35
  sec
  sbc g_y,x
  bmi @mx
  ldy #90
  jsr MulF2W
  clc
  adc g_y,x
  sta g_vy,x
  bra @mx
@ok: plx
@mx: lda g_vy,x
  cmp g_y,x
  bpl :+
  lda g_y,x
  sta g_vy,x
: rts

; ======================================================================================================================
; drawing (GhostDraw): X = a ghost of kind 3-8; spr_x, spr_y its centre on the screen

; EnDrawBegin (GhostDraw, first): may the tiles past the pool be shown (not while the card's are coming back, nor once
; the tally took them); the turning buffers nobody showed last frame are free; then the hazards (in front of the ghosts)
EnDrawBegin:
  AI16
  lda f:gl_rp
  bne @z
  lda f:gl_hi
  beq @z
  lda #1
  jsl TlAfterL
  eor #1
  bra :+
@z: lda #0
: sta f:gx_hiok
  ldx #0
@b: lda f:dy_use,x
  bne :+
  lda #$FFFF
  sta f:dy_own,x
: lda #0
  sta f:dy_use,x
  inx
  inx
  cpx #4
  bne @b
  lda f:gx_hiok
  bne :+
  rtl
: jmp HzDraw

; GxOkF (GhostDraw: a face's tile) / GxOkT: A = a tile → carry set if it may be shown now (A kept)
GxOkF:
  jsr GxOkT
  rtl
GxOkT:
  .a16
  cmp #0
  beq @n
  cmp #128
  bcc @h
  cmp #288
  bcc @y
@h: pha
  lda f:gx_hiok
  beq @n2
  pla
@y: sec
  rts
@n2: pla
@n: clc
  rts

; EnPre (before the ring and the face): the ones not seen as themselves → drawn here, carry set (nothing else)
EnPre:
  AI16
  lda g_st,x
  cmp #GST_CAUGHT
  bne :+
@no: clc
  rtl
: lda spr_x
  sta bqx
  lda spr_y
  sta bqy
  lda g_k,x
  sta bqk
  txa
  ora #$100
  sta bqi                    ; (a turning buffer's owner)
  lda g_k,x
  cmp #GK_PEEK
  bne @spl
  ; the peeker in the dark: a shimmer of it every 0.4 s, its eyes glinting between
  lda g_lit,x
  bne @no
  phx
  lda g_t,x
  ldx #24
  jsr Div8
  txa
  plx
  cmp #4
  bcs :+
  lda #GXF_PEEK_SHIMMER
  jsr GxPut
  sec
  rtl
: lda g_t,x
  and #4
  beq :+
  lda #GXF_PEEK_EYES
  jsr GxPut
: sec
  rtl
@spl:
  cmp #GK_SPLASH
  beq :+
  jmp @frm
:
  lda g_fix,x
  bne @no
  ; under the water (game.js drawGhost): '!' over it, its eyes, a bubble, the ripples about (x, y − 34)
  lda bqy
  sec
  sbc #34
  sta bqy
  lda g_t,x
  cmp #11
  bcc :+
  and #4
  beq :+
  lda f:TXT_B+'!'-32
  and #$FF
  clc
  adc #OT_SM
  ora #A_P6
  sta t2
  lda bqy
  sec
  sbc #16
  jsr GlyphAt
: lda g_t,x
  and #4
  beq :+
  lda #GXF_SPLASH_EYES
  jsr GxPut
: phx
  lda g_t,x
  ldx #9
  jsr Div8
  txa
  plx
  cmp #3
  bcs @rip
  sta bq9
  lda bqy
  pha
  sec
  sbc bq9
  sta bqy
  lda bqx
  pha
  lda g_t,x                  ; x + (t × 7) % 9 − 4
  asl
  asl
  asl
  sec
  sbc g_t,x
  phx
  ldx #9
  jsr Div8
  txa
  plx
  sec
  sbc #4
  clc
  adc bqx
  sta bqx
  lda #GXF_SPLASH_DOTX
  jsr GxPut
  pla
  sta bqx
  pla
  sta bqy
@rip: phx
  lda g_t,x
  ldx #45
  jsr Div8
  txa
  plx
  clc
  adc #GXF_SPLASH_RIP0
  jsr GxPut
  sec
  rtl
@frm:
  cmp #GK_FRAME
  bne @no2
  lda g_fix,x
  bne @no2
  lda g_lit,x
  bne @no2
  ; in its frame, in the dark: its eyes in the portrait (blinking, then staring), '!' before it leaves
  jsr Portrait
  lda g_t,x
  cmp #35
  bcc :+
  and #4
  beq :+
  lda f:TXT_D+'!'-32
  and #$FF
  clc
  adc #OT_SM
  ora #A_P7
  sta t2
  lda bqy
  sec
  sbc #26
  jsr GlyphAt
: lda g_t,x
  cmp #35
  bcs :+
  and #8
  beq :++
: lda #GXF_FRAME_EYES
  jsr GxPut
: lda #GXF_FRAME_PORTRAIT
  jsr GxPut
  sec
  rtl
@no2: clc
  rtl

; Portrait: X = a sitter → bqx, bqy its portrait's place on the screen (fx, fy)
Portrait:
  .a16
  lda g_pk,x
  sec
  sbc cam_x+2
  sta bqx
  lda g_by,x
  jsr BAsr6
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta bqy
  rts

; GlyphAt: t2 = a glyph's tile and attribute, A = its top's y, at bqx − 3 (keeps X)
GlyphAt:
  .a16
  sta t1
  lda bqx
  sec
  sbc #3
  sta t0
  stz t3
  phx
  jsl SprPutL
  plx
  rts

; EnBack (after the face: behind it): the dangler's thread, the comet's trail, the balloon, the portrait
EnBack:
  AI16
  lda oam_n                  ; (where its face ends: beam.s DkNote leaves the dangler's thread out of its box)
  sta f:dk_ob
  lda g_k,x
  sta bqk
  txa
  ora #$100
  sta bqi
  lda g_x,x
  sec
  sbc cam_x+2
  sta bqx
  lda g_y,x
  jsr BAsr6
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta bqy
  lda g_k,x
  cmp #GK_SPIDER
  bne @com
  ; a dot every 2 lines from the thread's top (or the screen's) to 5 over it: tiles of 4 dots, the last one pulled up
  lda g_by,x
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  cmp #OBJ_TOP-4
  bpl :+
  lda #OBJ_TOP-4
: sta bq9                    ; from
  lda bqy
  sec
  sbc #5
  sec
  sbc bq9
  bmi @r
  beq @r
  inc a
  lsr
  asl                        ; 2 × ⌈(y − 5 − from) / 2⌉
  clc
  adc bq9
  sec
  sbc #8
  sta bqa                    ; the last tile's top
@th: lda bq9
  cmp bqa
  bmi :+
  lda bqa
: sta bqy
  lda #GXF_SPIDER_THREAD
  jsr GxPut
  lda bq9
  cmp bqa
  bpl @r
  clc
  adc #8
  sta bq9
  bra @th
@com:
  cmp #GK_COMET
  bne @bal
  lda g_vy,x
  ldy #0
  cmp #121
  bcc :+
  iny
  cmp #135
  bcc :+
  iny
: tya
  clc
  adc #GXF_COMET_TRAIL0_45
  jsr GxPut
@r: rtl
@bal:
  cmp #GK_BAL
  bne @frm
  ; its string swings with sin(t / 15): 8 pictures, lit or not; unlit on a dark stage, the ones in palettes 4-7 that
  ; the dark's colour math reaches (gx.js 'bal|dk': palette 3 stayed bright in the dark)
  lda g_t,x
  ldy #22
  jsr MulUBw16
  clc
  adc #128
  xba
  and #7
  tay
  lda g_lit,x
  bne @bll
  lda st_flags
  and #1
  beq @bll
  tya
  clc
  adc #GXF_BAL_DK0
  bra @blp
@bll: tya
  asl
  clc
  adc g_lit,x
  clc
  adc #GXF_BAL_TOP00
@blp: jsr GxPut
  rtl
@frm:
  cmp #GK_FRAME
  bne @r
  jsr Portrait
  lda #GXF_FRAME_PORTRAIT
  jsr GxPut
  rtl

; MulUBw16: A (16 bits, ≤ 2979) × Y (≤ 22) → A (16 bits)
MulUBw16:
  .a16
  sty t0
  sta t1
  lda #0
@m: lsr t0
  bcc :+
  clc
  adc t1
: asl t1
  ldy t0
  bne @m
  rts

; GxPut: A = a frame of kind bqk → its sprites (8×8, in front of those put later) about bqx, bqy (a turning one: its
; tiles to a buffer that bqi owns; none free: not drawn). Keeps X.
GxPut:
  .a16
  phx
  sta t0
  asl
  adc t0
  sta t0                     ; its pointer in the kind's table
  lda bqk
  asl
  adc bqk
  tax
  lda f:GX_FR,x
  sta p1
  lda f:GX_FR+1,x
  sta p1+1
  ldy t0
  lda [p1],y
  sta p0
  iny
  lda [p1],y
  sta p0+1
  lda [p0]
  and #$FF
  bne :+
@r: plx
  rts
: sta bq0                    ; pieces
  asl
  asl
  inc a
  tay
  lda [p0],y
  and #$FF
  beq @st
  sta bq1                    ; its own tiles
  jsr DynShow
  bcs @r
  sta bq2
  lda #1
  sta bq3
  bra GxGo
@st: lda bqk
  asl
  tax
  lda f:gx_base,x
  jsr GxOkT
  bcc @r
  sta bq2
  stz bq3
GxGo: lda bq0                ; (a piece: 4 bytes dx + 128, dy + 128, attribute, tile (a set's: its place, tools/gx.js);
  sta f:gx_cnt               ; X the OAM's offset, t3 / t4 bqx / bqy − 128, bq1 the tile base with priority 3, p1 the
  lda oam_n                  ; halves (gx_half) — the hot loop of the hazards' bursts: kept short)
  cmp #128
  bcc :+
  plx
  rts
: asl
  asl
  tax
  lda bqx
  sec
  sbc #128
  sta t3
  lda bqy
  sec
  sbc #128
  sta t4
  lda bq2
  ora #$3000
  sta bq1
  lda f:gx_half
  sta p1
  ldy #1
@e: bit p1
  bpl @g
  lda bq0
  eor p1
  lsr
  bcs @sk4
@g: lda [p0],y               ; dx, dy: off the screen's sides (x −7 … 255, y −7 … 223), the next
  sta t2
  and #$FF
  clc
  adc t3
  sta t0
  clc
  adc #8
  cmp #256+8
  bcs @sk4
  lda t2
  xba
  and #$FF
  clc
  adc t4
  sta t1
  clc
  adc #8
  cmp #224+8
  bcs @sk4
  iny
  iny
  lda [p0],y                 ; attribute, tile → tile + base + attribute × 256
  xba
  clc
  adc bq1
  sta oam+2,x
  A8
  lda t0
  sta oam,x
  lda t1
  sta oam+1,x
  A16
  lda t0
  bpl :+
  phx
  jsr GxHi                   ; (x bit 8 in the high table)
  plx
: inx
  inx
  inx
  inx
  cpx #512
  bcs @x
  iny
  iny
  dec bq0
  bne @e
@x: txa
  lsr
  lsr
  sta oam_n
  plx
  rts
@sk4: iny
  iny
  iny
  iny
  dec bq0
  bne @e
  bra @x
; GxHi: X = an OAM offset → its x bit 8 set in the high table
GxHi:
  txa
  lsr
  lsr
  pha
  and #3
  tax
  A8
  lda f:XB8,x
  sta t2
  A16
  pla
  lsr
  lsr
  tax
  A8
  lda t2
  ora oam+512,x
  sta oam+512,x
  A16
  rts
XB8: .byte 1, 4, 16, 64

; GxAgain: the frame GxPut drew last, again at (bqx, bqy) (its tiles and pieces as they were: the burst's dots)
GxAgain:
  .a16
  phx
  lda f:gx_cnt
  sta bq0
  jmp GxGo

; DynShow: bqi = the owner, p0 = its frame, bq0 / bq1 its pieces / tiles → A = the buffer's first tile (carry clear),
; its tiles queued when the frame is new there; carry set: no buffer
DynShow:
  .a16
  lda f:gl_dyn
  beq @no
  lda bo_on
  bne @no
  ldx #0
@f: lda f:dy_own,x
  cmp bqi
  beq @have
  inx
  inx
  cpx #4
  bne @f
  ldx #0
@g: lda f:dy_own,x
  cmp #$FFFF
  beq @new
  inx
  inx
  cpx #4
  bne @g
@no: sec
  rts
@new: lda bqi
  sta f:dy_own,x
  lda #$FFFF
  sta f:dy_cur,x
@have:
  lda #1
  sta f:dy_use,x
  txa
  asl
  asl
  asl
  clc
  adc #DY_TILE0
  sta bq2
  lda p0
  cmp f:dy_cur,x
  beq @ok
  sta f:dy_cur,x
  ; its tiles: after the frame (1 + 4n + 1)
  lda p0+2
  sta t7
  lda #$80
  sta t6
  lda bq0
  asl
  asl
  clc
  adc #2
  adc p0
  pha
  lda bq1
  xba
  lsr
  lsr
  lsr
  tay                        ; × 32
  lda bq2
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  plx
  jsl VqPush
@ok: lda bq2
  clc
  rts

; ======================================================================================================================
; the stages' hazards (game.js stepShots): the cog (CLOCKWORK HALL), the firework shell and its embers (FIREWORK
; PIER), the hand (the graveyard). hz_y: the cog's and the ember's 10.6, the shell's and the hand's whole pixels.

; HzWave (EnSpawn, t5 = the kind): a cog or a shell waits for a fair moment; a hand comes up through the rail
HzWave:
  .a16
  ldx #0
  cmp #GK_COG
  beq @q
  ldx #2
  cmp #GK_SHELL
  beq @q
  ; the hand: 254 + dx ahead (the browser's 290), on the rail under the camera's − 56, not within 50 of a gap
  jsr WvA
  clc
  adc #254
  adc cam_x+2
  sta bq9
  sta bq8
  lda cam_y+2
  sec
  sbc #56
  sta bqd
  jsr RailBelow
  bcs @r
  sta bqa
  lda bq9
  sec
  sbc #50
  sta bqf
  clc
  adc #100
  sta bqe
  jsr GapsClear
  bcc @r
  jsr HzFree
  bcs @r
  lda #HZ_HAND
  jsr HzNew
  lda bq9
  sta f:hz_x,x
  lda bqa
  sta f:hz_y,x
  lda bq9
  phx
  ldx #3
  jsr Div8
  txa
  plx
  sta f:hz_a,x               ; its phase (x % 3)
@r: rtl
@q: lda f:hz_q,x
  inc a
  sta f:hz_q,x
  lda #0
  sta f:hz_qt,x
  rtl

; HzFree → X a free hazard (carry clear), carry set: none
HzFree:
  .a16
  ldx #0
@f: lda f:hz_k,x
  beq @y
  inx
  inx
  cpx #HZ_N*2
  bne @f
  sec
  rts
@y: clc
  rts
; HzNew: A = its kind → X's fields cleared
HzNew:
  .a16
  sta f:hz_k,x
  lda #0
  sta f:hz_t,x
  sta f:hz_xf,x
  sta f:hz_vx,x
  sta f:hz_vy,x
  sta f:hz_cap,x
  sta f:hz_a,x
  sta f:hz_b,x
  sta f:hz_c,x
  rts

; ---- a step (GhostStep, last) ----
HzStep:
  AI16
  lda bo_on
  bne @h
  ldx #0                     ; the queues: 0 cogs, 2 shells (240 frames with no fair moment: given up)
@q: lda f:hz_q,x
  beq @qn
  phx
  txa
  bne :+
  jsr CogTry
  bra :++
: jsr ShellTry
: plx
  bcs @qf
  cpx #0                     ; (cogQ: Chip.sfx('toss'); shellQ: Chip.sfx('spit'))
  bne :+
  SFX SFX_TOSS
  bra :++
: SFX SFX_SPIT
:
  lda f:hz_q,x
  dec a
  sta f:hz_q,x
  lda #0
  sta f:hz_qt,x
  bra @qn
@qf: lda f:hz_qt,x
  inc a
  sta f:hz_qt,x
  cmp #241
  bcc @qn
  lda #0
  sta f:hz_q,x
@qn: inx
  inx
  cpx #4
  bne @q
@h: ldx #0
@s: lda f:hz_k,x
  beq @n
  pha
  lda f:hz_t,x
  inc a
  sta f:hz_t,x
  lda f:hz_x,x
  sta bqx
  pla
  cmp #HZ_COG
  bne :+
  jsr HzCog
  bra @n
: cmp #HZ_SHELL
  bne :+
  jsr HzShell
  bra @n
: cmp #HZ_EMBER
  bne :+
  jsr HzEmber
  bra @n
: jsr HzHand
@n: inx
  inx
  cpx #HZ_N*2
  bne @s
  rtl

; HzGone: X leaves; the screen's left (the browser's cam.x − 30) → carry set if gone
HzLeft:
  .a16
  lda bqx
  sec
  sbc cam_x+2
  cmp #.loword(-66)
  bpl :+
HzGone:
  lda #0
  sta f:hz_k,x
  sec
  rts
: clc
  rts

; HzBox: t0 … t1, t2 … t3 (the thing's box, open) on the cart's (x − 14 … + 16, y − 26 … − 2): a miss
HzBox:
  .a16
  lda c_inv
  bne @n
  lda c_x+1
  sec
  sbc #14
  sec
  sbc t1
  bpl @n
  lda t0
  sec
  sbc c_x+1
  sec
  sbc #16
  bpl @n
  lda gs_cy
  sec
  sbc #26
  sec
  sbc t3
  bpl @n
  lda t2
  sec
  sbc gs_cy
  clc
  adc #2
  bpl @n
  lda #1
  sta hit_flag
@n: rts
; HzRound: bqx, bqy, A = r → HzBox of the square about it
HzRound:
  .a16
  sta t4
  lda bqx
  sec
  sbc t4
  sta t0
  lda bqx
  clc
  adc t4
  sta t1
  lda bqy
  sec
  sbc t4
  sta t2
  lda bqy
  clc
  adc t4
  sta t3
  bra HzBox

; HzLit: bqx, Y = y, A = r → carry set if in the light
HzLit:
  .a16
  sta t2
  sty t1
  lda bqx
  sta t0
  jsl InBeamL
  rts
; HzPts: A = points (BCD), Y = the pop's y (at bqx). Keeps X.
HzPts:
  .a16
  phx
  pha
  lda #PK_NUM
  sta sp_k
  pla
  ldx bqx
  jsl AddScoreAtL
  plx
  rts
; HzSpk: A = a spark colour, t0 = how many, Y = y (at bqx). Keeps X.
HzSpk:
  .a16
  phx
  lsr t0                     ; (half the browser's: the SFC's sprites and time go to the hazards themselves)
  bne :+
  inc t0
: ldx bqx
  jsl SparksL
  plx
  rts
; HzAddX: X's x += A (8.8, signed)
HzAddX:
  .a16
  clc
  adc f:hz_xf,x
  pha
  and #$FF
  sta f:hz_xf,x
  pla
  xba
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc f:hz_x,x
  sta f:hz_x,x
  sta bqx
  rts

; the cog: lit 6 frames it breaks (+100); rolls back at 0.9 along the rail (onto it within 10 below), falls (0.2)
HzCog:
  .a16
  lda f:hz_y,x
  jsr BAsr6
  sta bqy
  sec
  sbc #9
  tay
  lda #9
  jsr HzLit
  bcc @mv
  lda f:hz_cap,x
  inc a
  sta f:hz_cap,x
  cmp f:EZ+EZ_COG            ; (EASY 3)
  bcc @mv
  SFX SFX_FIZZ
  lda bqy
  sec
  sbc #16
  tay
  lda #$100
  jsr HzPts
  lda #8
  sta t0
  lda bqy
  sec
  sbc #7
  tay
  lda #SC_M
  jsr HzSpk
  jmp HzGone
@mv: lda #.loword(-230)
  jsr HzAddX
  lda f:hz_a,x               ; its turn: 8 pictures a quarter turn (rot −= 0.9 / 7)
  clc
  adc #168
  sta f:hz_a,x
  lda bqx
  sta bq8
  lda bqy
  sec
  sbc #12
  sta bqd
  phx
  jsr RailBelow
  plx
  bcs @fall
  sta t0
  sec
  sbc bqy
  cmp #10
  bpl @fall
  lda t0
  sta bqy
  jsr BAsl6
  sta f:hz_y,x
  lda #0
  sta f:hz_vy,x
  bra @hit
@fall:
  lda f:hz_vy,x
  clc
  adc #51
  sta f:hz_vy,x
  jsr BAsr2s
  clc
  adc f:hz_y,x
  sta f:hz_y,x
  jsr BAsr6
  sta bqy
@hit:
  lda bqy
  pha
  sec
  sbc #9
  sta bqy
  lda #6
  jsr HzRound
  pla
  sta bqy
  lda cam_y+2
  clc
  adc #226
  cmp bqy
  bpl :+
  jmp HzGone
: jmp HzLeft

; the firework shell: up from the sea to 84 over its rail by frame 40 (easing out), bursts there into 7 embers
HzShell:
  .a16
  lda f:hz_t,x
  cmp #41
  bcc :+
  jmp @b
:
  ; y = y0 − (y0 − by) × (1600 − (40 − t)²) / 1600
  eor #$FFFF
  sec
  adc #40
  A8
  sta WRMPYA
  sta WRMPYB
  A16
  nop
  nop
  lda #1600
  sec
  sbc RDMPYL
  lsr
  lsr
  lsr
  lsr
  sta t0                     ; 0 … 100
  lda f:hz_b,x
  sec
  sbc #84
  sta bq9                    ; by
  lda f:hz_c,x
  sec
  sbc bq9
  sta t1                     ; y0 − by
  A8
  sta WRMPYA
  lda t0
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYL
  sta t2
  lda t1+1
  and #$FF
  A8
  sta WRMPYA
  lda t0
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYL
  xba
  and #$FF00
  clc
  adc t2                     ; × (0 … 100)
  phx
  ldx #100
  jsr Div8
  plx
  eor #$FFFF
  sec
  adc f:hz_c,x
  sta f:hz_y,x
  lda f:hz_t,x
  cmp #40
  beq :+
  rts
: SFX SFX_THUD
  ; the burst: sparks, and the embers fall from there
  lda #16
  sta t0
  ldy bq9
  lda f:hz_a,x
  asl
  phx
  tax
  lda f:HZ_SC,x
  plx
  jsr HzSpk
  lda bq9
  jsr BAsl6
  sta bqb
  lda f:hz_a,x
  sta bqc
  stz bq7
@em: phx
  jsr HzFree
  bcs @ef
  lda #HZ_EMBER
  jsr HzNew
  lda bqx
  sta f:hz_x,x
  lda bqb
  sta f:hz_y,x
  ; vx = (i − 3) × 0.16 ± 0.03, vy = −0.55 + 0 … 0.1
  lda bq7
  sec
  sbc #3
  sta t0
  asl
  asl
  asl
  sta t1
  asl
  asl
  clc
  adc t1
  clc
  adc t0                     ; × 41
  sta t1
  jsl Rand16L
  and #15
  clc
  adc t1
  sec
  sbc #8
  sta f:hz_vx,x
  jsr EmberSet
  lda #$7FFF                 ; (its rail: found on its first turn)
  sta f:hz_c,x
  jsl Rand16L
  and #$FF
  phx
  ldx #26
  jsr Div8
  txa
  plx
  sec
  sbc #141
  sta f:hz_vy,x
@ef: plx
  inc bq7
  lda bq7
  cmp #7
  bcc @em
@r: rts
@b: cmp #151
  bcc :+
  jmp HzGone
: jmp HzLeft
HZ_SC: .word SC_P, SC_M, SC_X, SC_C

; EmberSet: X = an ember, its vx set → its colour (bqc), its spark's phase ((vx × 100 | 0) & 3), its tail (vx × 4)
EmberSet:
  .a16
  lda f:hz_vx,x
  sta t3
  bpl :+
  eor #$FFFF
  inc a
: ldy #100
  jsr MulUB                  ; |vx| × 100 / 256
  ldy t3
  bpl :+
  eor #$FFFF
  inc a
: and #3
  xba
  ora bqc
  sta f:hz_a,x
  lda t3
  clc
  adc #32
  jsr BAsr6
  sta f:hz_b,x
  rts

; an ember: lit 3 frames it goes out (+50); drifts down (0.022, to 0.8), out on the rail it reaches
HzEmber:
  .a16
  lda f:hz_y,x
  jsr BAsr6
  sta bqy
  tay
  lda #5
  jsr HzLit
  bcc @mv
  lda f:hz_cap,x
  inc a
  sta f:hz_cap,x
  cmp f:EZ+EZ_EMB            ; (EASY 2)
  bcc @mv
  SFX SFX_FIZZ
  lda bqy
  sec
  sbc #8
  tay
  lda #$50
  jsr HzPts
  lda #4
  sta t0
  ldy bqy
  jsr EmSpk
  jmp HzGone
@mv: lda f:hz_vx,x
  jsr HzAddX
  lda f:hz_vy,x
  clc
  adc #6
  cmp #206
  bmi :+
  lda #205
: sta f:hz_vy,x
  jsr BAsr2s
  clc
  adc f:hz_y,x
  sta f:hz_y,x
  jsr BAsr6
  sta bqy
  ; the rail under it (railBelow(x, y − 2)): looked for every 8 frames (by turns), kept in hz_c
  txa
  lsr
  eor f:hz_t,x
  and #7
  bne @rc
  lda bqx
  sta bq8
  lda bqy
  sec
  sbc #2
  sta bqd
  phx
  jsr RailBelow
  plx
  bcc :+
  lda #$7FFF
: sta f:hz_c,x
@rc: lda f:hz_c,x
  cmp #$7FFF
  beq @hit
  dec a
  cmp bqy
  beq :+
  bpl @hit
: tay
  lda #3
  sta t0
  jsr EmSpk
  jmp HzGone
@hit: lda #2
  jsr HzRound
  lda cam_y+2
  clc
  adc #216
  cmp bqy
  bpl :+
  jmp HzGone
: jmp HzLeft
; EmSpk: t0 sparks of X's colour at bqx, Y
EmSpk:
  .a16
  lda f:hz_a,x
  and #3
  asl
  phx
  tax
  lda f:HZ_SC,x
  plx
  jmp HzSpk

; the hand: cracks and a glow for 50 frames, up from 52 to 118 (lit 8 frames in 31-117: back down, +200), down by 126
HzHand:
  .a16
  lda f:hz_y,x
  sta bqy
  lda f:hz_t,x
  cmp #31
  bcc @t50
  cmp #118
  bcs @t50
  lda bqy
  sec
  sbc #8
  tay
  lda #7
  jsr HzLit
  bcc @t50
  jsl SndHit6
  lda f:hz_cap,x
  inc a
  sta f:hz_cap,x
  cmp f:EZ+EZ_HAND           ; (EASY 4)
  bcc @t50
  SFX SFX_FIZZ
  lda #118
  sta f:hz_t,x
  lda bqy
  sec
  sbc #20
  tay
  lda #$200
  jsr HzPts
  lda #8
  sta t0
  lda bqy
  sec
  sbc #8
  tay
  lda #SC_C
  jsr HzSpk
@t50:
  lda f:hz_t,x
  cmp #50
  bne @h
  SFX SFX_THUD
  lda shake
  cmp #3
  bcs :+
  lda #3
  sta shake
: lda #6
  sta t0
  lda bqy
  sec
  sbc #2
  tay
  lda #SC_8
  jsr HzSpk
@h: lda f:hz_t,x
  cmp #52
  bcc @g
  cmp #119
  bcs @g
  sec                        ; hh = min(16, (t − 50) × 3)
  sbc #50
  sta t0
  asl
  adc t0
  cmp #16
  bcc :+
  lda #16
: sta t4
  lda bqx
  sec
  sbc #5
  sta t0
  clc
  adc #10
  sta t1
  lda bqy
  sta t3
  sec
  sbc t4
  sta t2
  jsr HzBox
@g: lda f:hz_t,x
  cmp #127
  bcc :+
  jmp HzGone
: jmp HzLeft

; CogTry (cogQ): a cog thrown now if it may (boss.s CogWhere) → carry clear
CogTry:
  .a16
  jsr CogWhere
  bcs @r
  sta bq9
  jsr HzFree
  bcs @r
  lda #HZ_COG
  jsr HzNew
  lda bqb
  sta f:hz_x,x
  lda bq9
  jsr BAsl6
  sta f:hz_y,x
  clc
@r: rts

; ShellTry (shellLaunch): where the cart would be 130-160 frames on (by 5), with no broken rail near (40) from 30
; before to 20 after → a shell rising there from under the screen (carry clear)
ShellTry:
  .a16
  lda #130
  sta bqa
@t: lda bqa
  sec
  sbc #30
  jsr PathAt
  sec
  sbc #40
  sta bqf
  lda bqa
  clc
  adc #20
  jsr PathAt
  clc
  adc #40
  sta bqe
  jsr GapsClear
  bcc @n
  lda bqa
  jsr PathAt
  sta bq9
  sta bq8
  jsr RailNear
  bcs @n
  sta bqb
  jsr HzFree
  bcs @no
  lda #HZ_SHELL
  jsr HzNew
  lda bq9
  sta f:hz_x,x
  lda bqb
  sta f:hz_b,x
  lda cam_y+2
  clc
  adc #206
  sta f:hz_c,x
  sta f:hz_y,x
  lda frame
  and #3
  sta f:hz_a,x
  clc
  rts
@n: lda bqa
  clc
  adc #5
  sta bqa
  cmp #161
  bcc @t
@no: sec
  rts

; ---- drawing (EnDrawBegin): the hazards, in front of the ghosts ----
HzDraw:
  .a16
  ldx #0
@h: lda f:hz_k,x
  beq @n
  stx bqi                    ; (a turning buffer's owner)
  pha
  lda f:hz_x,x
  sec
  sbc cam_x+2
  sta bqx
  clc                        ; (far off the screen's sides: nothing of it shows)
  adc #96
  cmp #256+192
  bcc :+
  pla
  bra @n
: pla
  cmp #HZ_COG
  bne :+
  jsr DrCog
  bra @n
: cmp #HZ_SHELL
  bne :+
  jsr DrShell
  bra @n
: cmp #HZ_EMBER
  bne :+
  jsr DrEmber
  bra @n
: jsr DrHand
@n: inx
  inx
  cpx #HZ_N*2
  bne @h
  rtl

; Scr: A = a world y (px) → bqy on the screen
Scr:
  .a16
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta bqy
  rts

DrCog:
  .a16
  lda #GK_COG
  sta bqk
  lda f:hz_y,x
  jsr BAsr6
  sec
  sbc #9
  jsr Scr
  lda f:hz_cap,x             ; its light bar: round(10 × cap / 6) (EASY: / 3)
  beq :+
  asl
  phx
  tax
  lda f:d_hard
  beq @ez
  lda f:COG_BAR-2,x
  bra @bz
@ez: lda f:COG_BARE-2,x
@bz: plx
  clc
  adc #GXF_COG_BAR0
  jsr GxPut
: lda f:hz_a,x
  xba
  and #7
  clc
  adc #GXF_COG_COG0
  jmp GxPut
COG_BAR: .word 2, 3, 5, 7, 8
COG_BARE: .word 3, 7

DrShell:
  .a16
  lda #GK_SHELL
  sta bqk
  lda f:hz_t,x
  cmp #140
  bcc :+
  jmp @up
:
  ; the warning on the rail under its burst: dashes (2 × 1 every 4, from − 44 to + 44), the posts at ± 45
  lda f:hz_b,x
  sec
  sbc #2
  jsr Scr
  lda frame
  and #4
  beq :+
  lda #1
: clc
  adc #GXF_SHELL_WARN0
  pha
  lda f:ld_shed              ; (frames running late: half its dashes a frame, by turns)
  beq :+
  lda frame
  and #1
  ora #$8000
: sta f:gx_half
  pla
  jsr GxPut
  lda #0
  sta f:gx_half
@up: lda f:hz_t,x
  cmp #41
  bcs @b
  lda f:hz_y,x
  jsr Scr
  lda #GXF_SHELL_ROCKET
  jmp GxPut
@b: cmp #52
  bcc :+
  rts
: ; the burst: 16 dots at r = (t − 40) × 2
  sec
  sbc #41
  asl
  asl
  asl
  asl
  asl
  sta bq9                    ; its 16 (dx, dy)
  lda f:hz_b,x
  sec
  sbc #84
  jsr Scr
  lda bqx
  sta bqa
  lda bqy
  sta bqb
  lda f:hz_a,x
  clc
  adc #GXF_SHELL_BURSTP
  sta bqc
  lda #16
  sta bq8
  stz bqe
@p: lda f:ld_shed              ; (every other dot a frame, by turns: the burst sparkles; one in four while frames run late)
  beq :+
  lda #3
: ora #1
  sta t5
  lda bq8
  eor frame
  and t5
  bne @pn                    ; (not this frame: not placed either)
  phx
  ldx bq9
  lda f:TAB_BURST,x
  plx
  pha
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc bqa
  sta bqx
  pla
  xba
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc bqb
  sta bqy
  lda bqe                    ; (the first dot drawn: its picture; the rest: again)
  bne :+
  inc bqe
  lda bqc
  jsr GxPut
  bra @pn
: jsr GxAgain
@pn: inc bq9
  inc bq9
  dec bq8
  bne @p
  lda bqa
  sta bqx
@r: rts

DrEmber:
  .a16
  lda #GK_SHELL
  sta bqk
  lda f:hz_y,x
  jsr BAsr6
  jsr Scr
  ; its picture: colour × 4 + lit × 2 + its spark ((frame + phase) & 3 < 2)
  lda f:hz_a,x
  xba
  clc
  adc frame
  and #2
  eor #2
  lsr
  sta t0                     ; sp
  lda f:hz_cap,x
  beq :+
  lda #2
: ora t0
  sta t0
  lda f:hz_a,x
  and #3
  asl
  asl
  ora t0
  clc
  adc #GXF_SHELL_EMP00
  jmp GxPut                  ; (no tail on the SFC: its sprites go to the shells and the ghosts)

DrHand:
  .a16
  lda #GK_HAND
  sta bqk
  lda f:hz_y,x
  jsr Scr
  lda f:hz_t,x
  cmp #126
  bcc :+
  rts
: cmp #52
  bcs @hand
  ; cracks spreading, a green glow, '!'
  cmp #27
  bcc @gl
  and #4
  beq @gl
  lda f:TXT_B+'!'-32
  and #$FF
  clc
  adc #OT_SM
  ora #A_P7
  sta t2
  lda bqy
  sec
  sbc #22
  jsr GlyphAt
@gl: lda f:hz_t,x            ; r 12 + 2 sin(t / 3): the smaller under − 0.5
  ldy #217
  jsr MulUBw16
  lsr
  lsr
  lsr
  lsr
  jsr SinA
  cmp #.loword(-128)
  bmi :+
  lda #GXF_HAND_GLOW12
  bra :++
: lda #GXF_HAND_GLOW10
: jsr GxPut
  jmp @cr
@hand:
  ; up min(16, (t − 50) × 3, (126 − t) × 2); lit: hot on every other 2 frames; the first finger waves at the top
  sec
  sbc #50
  sta t0
  asl
  adc t0
  cmp #16
  bcc :+
  lda #16
: sta t1
  lda #126
  sec
  sbc f:hz_t,x
  asl
  cmp t1
  bcs :+
  sta t1
: lda f:hz_cap,x
  beq :+
  lda frame
  and #2
  beq :+
  lda #1
: sta t3                     ; hot
  lda t1
  beq @cr
  cmp #16
  beq @top
  asl
  ora t3
  phx
  tax
  lda f:TAB_HANDF,x
  plx
  and #$FF
  cmp #$FF
  beq @cr
  bra @hp
@top: lda frame              ; wv = round(sin(frame / 5 + ph)): 256 steps a turn → frame × 8.125 + ph × 41
  ldy #130
  jsr MulUBw16
  lsr
  lsr
  lsr
  lsr
  sta t0
  lda f:hz_a,x
  sta t1
  asl
  asl
  asl
  sta t2
  asl
  asl
  clc
  adc t2
  adc t1
  adc t0
  jsr SinA
  ldy #2
  cmp #128
  bpl :+
  dey
  cmp #.loword(-128)
  bpl :+
  beq :+
  dey
: sty t0                     ; wv + 1
  lda t3
  asl
  adc t3
  adc t0
  phx
  tax
  lda f:TAB_HAND16,x
  plx
  and #$FF
@hp: jsr GxPut
@cr: ; the cracks: |i| ≤ ⌈t / 5⌉ − 1 (5 from 30)
  lda f:hz_t,x
  cmp #30
  bcc :+
  lda #30
: clc
  adc #4
  phx
  ldx #5
  jsr Div8
  plx
  clc
  adc #GXF_HAND_CRACKM1
  jmp GxPut

; ---- small helpers ----
; ESubX / EAddX: g_x,X −= / += A (8.8)
ESubX:
  .a16
  eor #$FFFF
  inc a
EAddX:
  .a16
  clc
  adc g_xf,x
  pha
  and #$FF
  sta g_xf,x
  pla
  xba
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc g_x,x
  sta g_x,x
  rts
; (the high byte of the sum is the whole pixels moved, signed: the fraction kept in g_xf)

; EBob: y = by + sin(ang) × A (as ghost.s Bob)
EBob:
  .a16
  sta t0
  lda g_ang,x
  xba
  and #$FF
  asl
  phx
  tax
  lda f:TAB_SIN,x
  plx
  A8
  sta M7A
  xba
  sta M7A
  lda t0
  sta M7B
  A16
  lda MPYL
  cmp #$8000
  ror
  cmp #$8000
  ror
  clc
  adc g_by,x
  sta g_y,x
  rts

BAsr2s:
  .a16
  cmp #$8000
  ror
  cmp #$8000
  ror
  rts

; MulF2W: A (signed 16) × Y (0-255) / 256 → A (signed). Keeps X.
MulF2W:
  .a16
  sty t2
  A8
  sta M7A
  xba
  sta M7A
  lda t2
  lsr                        ; (the PPU's B is signed: half, then × 2)
  sta M7B
  A16
  lda MPYL+1
  asl
  rts

; MulUBw: A (0-255) × Y (0-255) → A × Y / 256 (whole)
MulUBw:
  .a16
  jmp MulUB

; Mul20: A × 20
Mul20:
  .a16
  bpl :+
  lda #0
: asl
  asl
  sta t0
  asl
  asl
  clc
  adc t0
  rts

; Sqrt16: A (0-65535) → ⌊√A⌋
Sqrt16:
  .a16
  sta t0
  stz t1                     ; result
  lda #$4000
  sta t2                     ; bit
@l: lda t1
  clc
  adc t2
  sta t3
  lda t0
  cmp t3
  bcc :+
  sec
  sbc t3
  sta t0
  lda t1
  lsr
  clc
  adc t2
  sta t1
  bra :++
: lsr t1
: lsr t2
  lsr t2
  bne @l
  lda t1
  rts

; Sqrt5120: A = d (px, 1-255) → √(5120 d) (tu × 16): √(80 d) × 8
Sqrt5120:
  .a16
  sta t0
  asl
  asl
  asl
  asl                        ; × 16
  sta t1
  asl
  asl
  clc
  adc t1                     ; × 80
  jsr Sqrt16
  asl
  asl
  asl
  rts

; Norm: (bq0, bq1) → (bq2, bq3) = 141 × it / |it|
Norm:
  .a16
  phx
  lda bq0
  sta bq4
  lda bq1
  sta bq5
  ; down to within ±127
@s: lda bq4
  jsr Abs
  cmp #128
  bcs @h
  lda bq5
  jsr Abs
  cmp #128
  bcc @k
@h: lda bq4
  cmp #$8000
  ror
  sta bq4
  lda bq5
  cmp #$8000
  ror
  sta bq5
  bra @s
@k: lda bq4
  jsr Abs
  A8
  sta WRMPYA
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  sta bq6
  lda bq5
  jsr Abs
  A8
  sta WRMPYA
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  clc
  adc bq6
  jsr Sqrt16
  bne :+
  inc a
: sta bq6                    ; d (1-180)
  lda bq4
  jsr @one
  sta bq2
  lda bq5
  jsr @one
  sta bq3
  plx
  rts
@one: pha
  jsr Abs
  A8
  sta WRMPYA
  lda #141
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  ldx bq6
  jsr Div8
  ply
  bpl :+
  eor #$FFFF
  inc a
: rts
Abs:
  .a16
  bpl :+
  eor #$FFFF
  inc a
: rts
