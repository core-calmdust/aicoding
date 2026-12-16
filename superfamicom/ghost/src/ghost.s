; GHOST TRAIN (SFC) — the ghosts (game.js spawnWave / stepGhosts / catchGhost / drawGhost)
; x: whole pixels + a fraction byte, y: 10.6. Kinds as tools/course.js KINDS.

MAXG = 12
RS_TILE = 96               ; 8 partial-quadrant slots of the capture ring (the 4th double row)
RS_MAX = 8
GK_SHEET = 0
GK_POP = 1
GK_IMP = 2
GK_PEEK = 3
GK_BAL = 4
GST_FREE = 0
GST_MOVE = 1
GST_CAUGHT = 2
GST_SIT = 3               ; imp waiting
GST_HOP = 4
GST_DOWN = 5              ; balloon coming down
; screen offsets, browser − 36 (the cart sits at 64 here, 100 there: everything keeps its distance to the cart)
SPAWN_X = 300
WAVE_X = 304
GONE_X = 96

.segment "ZEROPAGE"
gs_py: .res 2                ; GhostStep: the ghost's y in pixels, the cart's
gs_cy: .res 2
.segment "BSS"
g_st: .res MAXG*2
g_k: .res MAXG*2
g_x: .res MAXG*2
g_xf: .res MAXG*2
g_y: .res MAXG*2
g_by: .res MAXG*2
g_t: .res MAXG*2
g_ang: .res MAXG*2
g_cap: .res MAXG*2
g_vy: .res MAXG*2
g_ct: .res MAXG*2
g_lit: .res MAXG*2
g_gi: .res MAXG*2
g_fix: .res MAXG*2
g_pk: .res MAXG*2            ; a pop's pack (0-7) and how many in it
g_pn: .res MAXG*2
pk_id: .res 2
pk_c: .res 16                ; caught in each pack
wi: .res 2                ; the next wave
chain: .res 2
caught: .res 2
score: .res 4             ; BCD, 8 digits
g_tile: .res 9*6*2        ; VRAM tile of each face's frames (0 = not loaded)
s_next: .res 2            ; next free piece in the static pool
lx: .res 2                ; the lamp in the world (whole pixels)
ly: .res 2
e_p: .res 2               ; this frame's beam edge record (offset in TAB_EDGE)
blen: .res 2
gl_m: .res 2
gl_k: .res 2
gl_b: .res 2
gl_f: .res 2
gl_n: .res 2
gl_mk: .res 2              ; GhostLoad: the kinds of this pass
s_keep: .res 2             ; the pool's pieces the boss leaves alone (its popcorn's)
ring_full: .res 8          ; per radius: the tile of its 4 full quadrants (0 = not used here)
rs_n: .res 2
rs_up: .res 2
rs_key: .res RS_MAX*2
rd_r: .res 2
rd_n: .res 2
rd_q: .res 2
rd_y: .res 2
rd_x: .res 2
rd_x0: .res 2
hit_flag: .res 2           ; a ghost touched the cart this frame
.segment "CODE"

; per boss (st_flags bits 4-6): the ghost kinds it makes (bits as the stage's kinds mask: 1 sheet, 2 pop, …)
BOSS_KEEP: .word 0, 2, 0, 0, 1   ; (THE MANOR lets sheets out)
; per kind: capture time ×2 (frames), points (BCD), radius, half size
K_CAP2: .word 28, 12, 40, 24, 20, 20, 12, 24, 16
K_PTS: .word $200, $100, $300, $500, $300, $300, $800, $400, $300
K_R: .word 7, 4, 6, 7, 6, 6, 5, 7, 5
K_RING: .word 3, 0, 2, 3, 2, 2, 1, 3, 2   ; radius 8 / 9 / 10 / 12 → 0-3
; a ring quadrant's piece from the centre (top-right, bottom-right, bottom-left, top-left)
RING_OX: .word 0, 0, .loword(-15), .loword(-15)
RING_OY: .word .loword(-15), 0, 0, .loword(-15)


OT_POOL = 128             ; static frames: from the 5th double row

; ---- stage start: load the faces this stage uses and the items into the static pool (forced blank) ----
GhostLoad:
  AI16
  stz s_next
  ldx #0
@c: stz g_tile,x
  inx
  inx
  cpx #9*6*2
  bne @c
  ldx #0
@z: stz ring_full,x
  stz rs_key,x
  stz rs_key+8,x
  inx
  inx
  cpx #8
  bne @z
  ; the kinds the stage's boss makes (its popcorn) first, with their capture rings: the boss takes the rest of the
  ; pool once the stage's own ghosts are gone (s_keep, boss.s)
  lda st_flags
  lsr
  lsr
  lsr
  lsr
  and #7
  asl
  tax
  ldy #55
  lda [hdr],y
  and f:BOSS_KEEP,x
  sta gl_mk
  jsr KindsLoad
  lda s_next
  sta s_keep
  ldy #55
  lda [hdr],y
  sta gl_mk
  jsr KindsLoad
  ; ghosts off
  ldx #0
@g: stz g_st,x
  inx
  inx
  cpx #MAXG*2
  bne @g
  stz wi
  stz chain
  rtl

; KindsLoad: the six frames of each kind in gl_mk not loaded yet, then their capture rings
KindsLoad:
  .a16
  .i16
  lda gl_mk
  sta gl_m                   ; kinds mask
  stz gl_k
@k: lsr gl_m
  bcc @nk
  lda gl_k                   ; its six frames
  asl
  sta gl_b
  asl
  adc gl_b                   ; ×6
  sta gl_b
  asl
  tax
  lda g_tile,x
  bne @nk                    ; (loaded)
  stz gl_f
@f: lda gl_b
  clc
  adc gl_f
  tax
  lda f:TAB_GFR,x
  and #$FF
  ldx #.loword(SPR_GHOSTS)
  ldy #^SPR_GHOSTS
  sty t7
  jsl FramePtr
  jsr StaticPut
  pha
  lda gl_b
  clc
  adc gl_f
  asl
  tax
  pla
  sta g_tile,x
  jsl VqFlush
  inc gl_f
  lda gl_f
  cmp #6
  bne @f
@nk: inc gl_k
  lda gl_k
  cmp #9
  bne @k
  jmp RingLoad

; RingLoad: the full quadrants of each radius this stage's kinds use, 4 pieces in a row of the pool
RingLoad:
  .a16
  .i16
  lda gl_mk
  sta gl_m
  stz gl_k
@k: lsr gl_m
  bcs @kh
  jmp @nk
@kh:
  lda gl_k
  asl
  tax
  lda K_RING,x
  asl
  sta gl_b                   ; radius × 2
  tax
  lda ring_full,x
  bne @nk
  lda s_next                 ; 4 pieces in one row
  and #7
  cmp #5
  bcc :+
  lda s_next
  ora #7
  inc a
  sta s_next
: lda s_next
  and #7
  asl
  sta t2
  lda s_next
  and #$FFF8
  asl
  asl
  clc
  adc t2
  adc #OT_POOL
  ldx gl_b
  sta ring_full,x
  sta gl_n
  lda s_next
  clc
  adc #4
  sta s_next
  stz gl_f                   ; quadrant
@q: lda gl_b                 ; piece ((r × 4 + q) × 6 + 5) × 128
  asl
  clc
  adc gl_f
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
  lda gl_f
  asl
  clc
  adc gl_n
  jsr RingUp
  jsl VqFlush
  inc gl_f
  lda gl_f
  cmp #4
  bne @q
@nk: inc gl_k
  lda gl_k
  cmp #9
  beq @kd
  jmp @k
@kd:
  rts

; RingUp: A = OBJ tile, t3 = the piece's 128 bytes (bank RING_PCS) → two VRAM queue entries
RingUp:
  .a16
  .i16
  sta t2
  lda #^RING_PCS
  sta t7
  lda #$80
  sta t6
  lda t2
  jsr ObjVA
  ldx t3
  ldy #64
  jsl VqPush
  lda t2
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
  rts

; RingDraw: X = a ghost in the light; spr_x / spr_y its centre on the screen. n = ⌈24 × cap / cap max⌉ dots
RingDraw:
  .a16
  .i16
  phx
  stx rd_x
  lda spr_x
  sta rd_x0
  lda g_k,x
  asl
  tay
  lda K_RING,y
  sta rd_r
  lda g_cap,x
  sta t0
  asl
  adc t0
  asl
  asl
  asl                        ; × 24
  clc
  adc K_CAP2,y
  dec a
  phy
  ldx K_CAP2,y
  jsr DivU8
  ply
  cmp #24
  bcc :+
  lda #24
: sta rd_n
  ldx rd_x
  lda g_k,x
  cmp #GK_IMP
  bne :+
  lda spr_y
  sec
  sbc #6
  bra @y
: lda spr_y
@y: sta rd_y
  ; full quadrants
  stz rd_q
@f: lda rd_n
  sec
  sbc #6
  bcc @part
  sta rd_n
  lda rd_r
  asl
  tax
  lda rd_q
  asl
  clc
  adc ring_full,x
  ora #$3E00                 ; priority 3, palette 7
  sta t2
  jsr @put
  inc rd_q
  lda rd_q
  cmp #4
  bne @f
  bra @d
@part:
  lda rd_n
  beq @d
  lda rs_n
  cmp #RS_MAX
  bcs @d
  inc rs_n
  asl
  tax                        ; the slot
  lda rd_r                   ; the piece: (r × 4 + q) × 6 + n − 1
  asl
  asl
  clc
  adc rd_q
  sta t0
  asl
  adc t0
  asl
  clc
  adc rd_n
  sta t0                     ; + 1 (0 = empty)
  cmp rs_key,x
  beq @have
  lda rs_up
  cmp #4
  bcs @d                     ; enough uploads this frame: next frame
  lda vq_n
  cmp #VQ_MAX-2
  bcs @d
  inc rs_up
  lda t0
  sta rs_key,x
  dec a
  xba
  lsr
  clc
  adc #.loword(RING_PCS)
  sta t3
  phx
  txa
  clc
  adc #RS_TILE
  jsr RingUp
  plx
@have:
  txa
  clc
  adc #RS_TILE
  ora #$3E00
  sta t2
  jsr @put
@d: plx
  rts
@put:
  lda rd_q
  asl
  tay
  lda rd_x0
  clc
  adc RING_OX,y
  sta t0
  lda rd_y
  clc
  adc RING_OY,y
  sta t1
  lda #1
  sta t3
  jmp SprPut

; StaticPut: p0 = a frame → uploads it into the pool, A = its first tile
StaticPut:
  .a16
  .i16
  lda [p0]
  and #$FF
  sta gl_n
  lda s_next
  and #7
  clc
  adc gl_n
  cmp #9
  bcc :+
  lda s_next                 ; would cross the double row: the next one
  ora #7
  inc a
  sta s_next
: lda s_next
  and #7
  asl
  sta t2
  lda s_next
  and #$FFF8
  asl
  asl
  clc
  adc t2
  clc
  adc #OT_POOL
  pha
  jsl FrameUpload
  lda s_next
  clc
  adc gl_n
  sta s_next
  pla
  rts

; ---- waves: spawn what the camera reaches ----
WaveStep:
  AI16
@w: lda wi
  asl
  sta t0
  asl
  asl
  adc t0                     ; ×10
  inc a
  inc a
  tay
  lda wi
  cmp [waves_p]
  bcc :+
  rtl
: lda [waves_p],y            ; x
  sec
  sbc cam_x+2
  bmi @go
  cmp #WAVE_X
  bcc @go
  rtl
@go:
  phy
  jsr Spawn
  ply
  inc wi
  bra @w

; Spawn: Y = the wave's record offset
Spawn:
  .a16
  .i16
  sty t6
  iny
  iny
  lda [waves_p],y
  and #$FF
  sta t5                     ; kind
  cmp #GK_SHEET
  bne :+
  jmp SpSheet
: cmp #GK_POP
  bne :+
  jmp SpPop
: cmp #GK_IMP
  bne :+
  jmp SpImp
: rts

; a free slot → X (carry clear), or carry set
GFree:
  .a16
  ldx #0
@l: lda g_st,x
  beq @y
  inx
  inx
  cpx #MAXG*2
  bne @l
  sec
  rts
@y: stz g_t,x
  stz g_cap,x
  stz g_lit,x
  stz g_xf,x
  stz g_vy,x
  stz g_fix,x
  lda #GST_MOVE
  sta g_st,x
  lda t5
  sta g_k,x
  ; its number for the count (the wave's first ghost + i)
  ldy t6
  iny
  iny
  iny
  iny
  iny
  iny
  iny
  iny
  lda [waves_p],y
  sta g_gi,x
  clc
  rts

; wave field helpers: y (10.6) and a
WaveY:
  .a16
  ldy t6
  iny
  iny
  iny
  lda [waves_p],y
  asl
  asl
  asl
  asl
  asl
  asl
  rts
WaveA:
  .a16
  ldy t6
  iny
  iny
  iny
  iny
  iny
  lda [waves_p],y
  rts

SpSheet:
  jsr GFree
  bcs @d
  jsr WaveA
  clc
  adc cam_x+2
  adc #SPAWN_X
  sta g_x,x
  jsr WaveY
  sta g_y,x
  sta g_by,x
  ; phase: fixed ones from x % 7, others at random (rad × 40.7)
  ldy t6
  iny
  iny
  iny
  iny
  iny
  iny
  iny
  lda [waves_p],y
  and #1
  sta g_fix,x
  beq @r
  ldy t6
  lda [waves_p],y
  phx
  ldx #7
  jsr DivU8
  txa
  plx
  sta t0
  asl
  asl
  asl
  asl
  asl
  clc
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0                     ; ×41
  bra @p
@r: jsr Rand16
  and #$FF
@p: xba
  and #$FF00
  sta g_ang,x
@d: rts

SpPop:
  jsr WaveA
  sta t4                     ; n
  stz t3                     ; i
  lda pk_id
  inc a
  and #7
  sta pk_id
  asl
  tax
  stz pk_c,x
@l: jsr GFree
  bcs @d
  lda t3
  asl
  asl
  asl
  asl                        ; i × 16
  clc
  adc cam_x+2
  adc #SPAWN_X
  sta g_x,x
  jsr WaveY
  sta g_y,x
  sta g_by,x
  lda t3
  asl
  asl
  asl
  eor #$FFFF
  inc a
  sta g_t,x                  ; t = −8i: they come one after another
  lda g_gi,x
  cmp #$FFFF
  beq :+
  clc
  adc t3
  sta g_gi,x
: stz g_ang,x
  lda pk_id
  sta g_pk,x
  lda t4
  sta g_pn,x
  inc t3
  lda t3
  cmp t4
  bne @l
@d: rts

SpImp:
  ; on the rail 40 px past the wave's x: the highest (or with route down, the lowest) rail there
  ldy t6
  lda [waves_p],y
  clc
  adc #40
  sta t4
  jsr WaveA
  sta t3                     ; 1 = the lower rail
  lda #$8000
  sta t2                     ; y found
  ldx #0
  lda n_rails
  sta t1
@r: lda t4
  cmp rails,x
  bmi @n
  cmp rails+2,x
  bpl @n
  phx
  stz t5
  jsr RailAt
  plx
  ldy t2
  cpy #$8000
  beq @take
  cmp t2
  ldy t3
  bne @low
  bpl @n                     ; higher = smaller y
  bra @take
@low: bmi @n
@take: sta t2
@n: txa
  clc
  adc #RAIL_SZ
  tax
  dec t1
  bne @r
  lda #GK_IMP
  sta t5
  lda t2
  cmp #$8000
  beq @d
  jsr GFree
  bcs @d
  lda t4
  sta g_x,x
  lda t2
  sta g_y,x
  lda #GST_SIT
  sta g_st,x
@d: rts

; GSubX: g_x,X −= A (8.8)
GSubX:
  .a16
  sta t0
  lda g_xf,x
  sec
  sbc t0
  pha
  and #$FF
  sta g_xf,x
  pla
  bpl :+
  ora #$00FF                 ; (the borrow: whole pixels down)
  xba
  ora #$FF00
  bra @a
: xba
  and #$00FF
@a: clc
  adc g_x,x
  sta g_x,x
  rts

; ---- the beam's geometry this frame: lamp in the world, edges ----
BeamGeom:
  AI16
  lda b_ai
  asl
  tax
  lda f:TAB_LAMP,x
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc c_x+1
  sta lx
  lda f:TAB_LAMP+1,x
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: sta t0
  lda c_y
  jsr Asr6s
  clc
  adc t0
  sta ly
  ; the edge record: (ai × 26 + bl) × 6
  lda b_ai
  sta t0
  asl
  asl
  asl
  asl
  asl
  sec
  sbc t0
  sbc t0
  sbc t0
  sbc t0
  sbc t0
  sbc t0
  sta t0
  lda bat+1
  and #$FF
  lsr
  lsr
  cmp #26
  bcc :+
  lda #25
: clc
  adc t0
  sta t0
  asl
  adc t0
  asl
  sta e_p
  tax
  lda f:TAB_EDGE+4,x
  sta blen
  rtl

; InBeamL: InBeam for the other banks (boss.s)
InBeamL:
  jsr InBeam
  rtl

; InBeam: X = ghost, t0 = its centre x, t1 = y (px), t2 = r → carry set if lit
InBeam:
  .a16
  .i16
  lda beam_on
  bne :+
  clc
  rts
: phx
  lda t0
  sec
  sbc lx
  sta t3                     ; dx
  lda t1
  sec
  sbc ly
  sta t4                     ; dy
  ; |dx|, |dy| < 256 or out
  lda t3
  bpl :+
  eor #$FFFF
  inc a
: cmp #256
  bcc :+
  jmp @no
:
  sta m_a
  lda t4
  bpl :+
  eor #$FFFF
  inc a
: cmp #256
  bcc :+
  jmp @no
:
  sta m_b
  ; d² vs (len + r)²; close by: lit
  A8
  lda m_a
  sta WRMPYA
  sta WRMPYB
  nop
  nop
  nop
  A16
  lda RDMPYL
  sta t5
  A8
  lda m_b
  sta WRMPYA
  sta WRMPYB
  nop
  nop
  nop
  A16
  lda RDMPYL
  clc
  adc t5
  bcs @no
  sta t5                     ; d²
  lda t2
  clc
  adc #2
  A8
  sta WRMPYA
  sta WRMPYB
  nop
  nop
  nop
  A16
  lda RDMPYL
  cmp t5
  bcs @yes                   ; d < r + 2
  lda blen
  clc
  adc t2
  cmp #256
  bcs :+
  A8
  sta WRMPYA
  sta WRMPYB
  nop
  nop
  nop
  A16
  lda RDMPYL
  cmp t5
  bcc @no                    ; d > len + r
: ; inside both edges, widened by r: cross(e1, p) ≥ −r, cross(e2, p) ≤ r  (e × 127; M7: 16 × 8 signed → /256)
  ldx e_p
  lda f:TAB_EDGE,x           ; cos1, sin1
  jsr Cross
  clc
  adc t2
  bmi @no
  ldx e_p
  lda f:TAB_EDGE+2,x
  jsr Cross
  sec
  sbc t2
  beq @yes
  bpl @no
@yes: plx
  sec
  rts
@no: plx
  clc
  rts
; A = (cos, sin) bytes × 127 → cos × dy − sin × dx in pixels (× 127 / 128)
Cross:
  .a16
  sta t7
  A8
  lda t4
  sta M7A
  lda t4+1
  sta M7A
  lda t7
  sta M7B
  A16
  lda MPYL+1
  sta t6                     ; cos × dy / 256
  A8
  lda t3
  sta M7A
  lda t3+1
  sta M7A
  lda t7+1
  sta M7B
  A16
  lda t6
  sec
  sbc MPYL+1
  asl                        ; × 2: back to pixels (× 127/128)
  rts

; ---- every ghost, one step (game.js stepGhosts) ----
GhostStep:
  AI16
  stz hit_flag
  lda c_y                    ; (the cart's y in pixels, for every ghost)
  jsr Asr6s
  sta gs_cy
  jsl BeamGeom
  ldx #0
@g: lda g_st,x
  bne :+
  jmp @next
: inc g_t,x
  cmp #GST_CAUGHT
  bne @live
  ; caught: drawn into the lamp, gone after 15 frames
  lda lx
  sec
  sbc g_x,x
  jsr Asr2
  clc
  adc g_x,x
  sta g_x,x
  lda ly
  asl
  asl
  asl
  asl
  asl
  asl
  sec
  sbc g_y,x
  jsr Asr2
  clc
  adc g_y,x
  sta g_y,x
  inc g_ct,x
  lda g_ct,x
  cmp #15
  bcc :+
  stz g_st,x
: jmp @next
@live:
  ; the light
  lda g_x,x
  sta t0
  lda g_y,x
  jsr Asr6s
  sta t1
  lda g_k,x
  cmp #GK_IMP
  bne :+
  lda t1
  sec
  sbc #6
  sta t1
: lda g_k,x
  asl
  tay
  lda K_R,y
  sta t2
  jsr InBeam
  lda #0
  rol
  sta g_lit,x
  beq @dark
  ; frozen in the light, the ring fills
  inc g_cap,x
  inc g_cap,x
  lda g_k,x
  asl
  tay
  lda g_cap,x
  cmp K_CAP2,y
  bcc :+
  jsr Catch
  jmp @next
: lda g_st,x
  cmp #GST_HOP
  bne :+
  lda g_vy,x                 ; an imp in the air still falls
  clc
  adc #77
  sta g_vy,x
  jsr Asr2
  clc
  adc g_y,x
  sta g_y,x
  jsr ImpLand
: lda g_k,x                  ; a balloon coming down stops in the light
  cmp #GK_BAL
  bne :+
  lda g_st,x
  cmp #GST_DOWN
  bne :+
  lda #GST_MOVE
  sta g_st,x
: jmp @next                  ; frozen in the light: it cannot hit
@dark:
  lda g_cap,x
  beq :+
  dec g_cap,x
: lda g_t,x
  bpl :+
  jmp @next
: lda g_k,x
  cmp #GK_SHEET
  bne @np
  ; sheet: drifts left (0.45), eases toward the cart's height while ahead of it, bobs 9 px (t / 18); g_fix 1: a fixed
  ; one (no easing), 2: let out of THE MANOR's window (1.4 × the speed)
  ldy #8
  lda #115
  pha
  lda g_fix,x
  cmp #2
  bne :+
  pla
  lda #161
  pha
  ldy #11
: sty t1
  pla
  jsr GSubX
  lda g_fix,x
  cmp #1
  beq @sb
  lda g_x,x
  sec
  sbc c_x+1
  bmi @sb
  beq @sb
  lda c_y
  sec
  sbc #20*64
  sec
  sbc g_by,x
  beq @sb
  bmi :+
  lda g_by,x
  clc
  adc t1
  sta g_by,x
  bra @sb
: lda g_by,x
  sec
  sbc t1
  sta g_by,x
@sb: lda g_ang,x
  clc
  adc #579
  sta g_ang,x
  lda #9
  jsr Bob
  jmp @hit
@np: cmp #GK_POP
  bne @ni
  ; pop: quick (0.9; the boss's popcorn 1.1 × that), bobs 18 px (t / 13)
  lda g_fix,x
  beq :+
  lda #253
  bra :++
: lda #230
: jsr GSubX
  lda g_ang,x
  clc
  adc #802
  sta g_ang,x
  lda #18
  jsr Bob
  jmp @hit
@ni: cmp #GK_IMP
  bne @hit
  lda g_st,x
  cmp #GST_SIT
  bne @hop
  lda g_x,x
  sec
  sbc c_x+1
  cmp #150
  bpl @hit
  lda #GST_HOP
  sta g_st,x
  lda #.loword(-666)         ; −2.6
  sta g_vy,x
  bra @hit
@hop:
  lda #179                   ; 0.7
  jsr GSubX
  lda g_vy,x
  clc
  adc #46                    ; 0.18
  sta g_vy,x
  jsr Asr2
  clc
  adc g_y,x
  sta g_y,x
  jsr ImpLand
@hit:
  ; touching the cart: a miss (cartBox x −14 … +16, y −26 … −2; the ghost's r − 1)
  lda g_y,x                  ; (its y in pixels, for here and @gone)
  jsr Asr6s
  sta gs_py
  lda c_inv
  bne @gone
  lda g_st,x
  bne :+
  jmp @next
:
  lda g_k,x
  asl
  tay
  lda K_R,y
  dec a
  sta t2
  lda g_x,x
  clc
  adc t2
  sec
  sbc c_x+1
  cmp #.loword(-14)
  bmi @gone
  lda g_x,x
  sec
  sbc t2
  sec
  sbc c_x+1
  cmp #16
  bpl @gone
  lda gs_py
  sta t0
  lda g_k,x
  cmp #GK_IMP
  bne :+
  lda t0
  sec
  sbc #6
  sta t0
: lda gs_cy
  sta t1
  lda t0
  clc
  adc t2
  sec
  sbc t1
  cmp #.loword(-26)
  bmi @gone
  lda t0
  sec
  sbc t2
  sec
  sbc t1
  cmp #.loword(-2)
  bpl @gone
  lda #1
  sta hit_flag
@gone:
  ; off the back of the screen, or fallen far below: gone
  lda g_x,x
  sec
  sbc cam_x+2
  cmp #.loword(-GONE_X)
  bpl :+
  stz g_st,x
: lda gs_py
  sec
  sbc cam_y+2
  cmp #VIEWH+120
  bmi @next
  stz g_st,x
@next:
  inx
  inx
  cpx #MAXG*2
  beq :+
  jmp @g
: rtl

; y = by + sin(ang) × A  (sin × 256 × A fits a word; >> 2 = × 64)
Bob:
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
  A8                         ; (the PPU's signed 16 × 8 multiply: the amplitude is a small positive)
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

; an imp lands on the rail under it and hops again
ImpLand:
  .a16
  lda g_vy,x
  bpl :+
  jmp @d
:
  ; the rail under (x, y − 6) nearest below
  phx
  lda g_x,x
  sta t4
  lda g_y,x
  sec
  sbc #6*64
  sta t3
  lda #$7FFF
  sta t2
  ldy #0
  lda n_rails
  sta t1
  tyx
@r: lda t4
  cmp rails,x
  bmi @n
  cmp rails+2,x
  bpl @n
  phx
  stz t5
  jsr RailAt
  plx
  cmp t3
  bmi @n
  cmp t2
  bpl @n
  sta t2
@n: txa
  clc
  adc #RAIL_SZ
  tax
  dec t1
  bne @r
  plx
  lda t2
  cmp #$7FFF
  beq @d
  lda g_y,x
  cmp t2
  bmi @d
  lda t2
  sta g_y,x
  ; −2.4 − (t % 3) × 0.3
  lda g_t,x
  phx
  ldx #3
  jsr DivU8
  txa
  plx
  sta t0
  asl
  asl
  asl
  asl
  asl
  asl
  sta t1
  lda t0
  asl
  asl
  asl
  asl
  clc
  adc t1                     ; × 77 ≈ 0.3
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  adc t0
  clc
  adc #614                   ; 2.4
  eor #$FFFF
  inc a
  sta g_vy,x
@d: rts

; Catch: X = the ghost (catchGhost)
Catch:
  .a16
  lda #GST_CAUGHT
  sta g_st,x
  stz g_ct,x
  ; points × 2^chain (up to 16)
  lda g_k,x
  asl
  tay
  lda K_PTS,y
  sta t0
  lda chain
  cmp #4
  bcc :+
  lda #4
: tay
  beq @a
@m: lda t0                   ; double in BCD
  sed
  clc
  adc t0
  cld
  sta t0
  dey
  bne @m
@a: phx
  lda g_x,x
  sta cg_x
  lda g_y,x
  jsr Asr6s
  sta cg_y
  ; the points (gold from ×4 on), GOTCHA! above
  lda #PK_NUM
  ldy chain
  cpy #2
  bcc :+
  lda #PK_NUMG
: sta sp_k
  lda cg_y
  sec
  sbc #12
  tay
  ldx cg_x
  lda t0
  jsr AddScoreAt
  lda cg_y
  sec
  sbc #22
  tay
  ldx cg_x
  lda #PK_GOTCHA
  jsr PopAdd
  plx
  inc chain
  ; the battery +4
  lda bat
  clc
  adc #4*256
  cmp #BAT_FULL
  bcc :+
  lda #BAT_FULL
: sta bat
  inc caught
  phx
  jsr CatchMore
  plx
  rts

; AddScore: A = points (BCD)
AddScore:
  .a16
  sed
  clc
  adc score
  sta score
  lda score+2
  adc #0
  sta score+2
  cld
  jmp LifeCheck

; ---- drawing ----
GhostDraw:
  AI16
  stz rs_n
  stz rs_up
  ldx #0
@g: lda g_st,x
  bne :+
  jmp @next
: lda g_x,x
  sec
  sbc cam_x+2
  sta spr_x
  cmp #.loword(-24)
  bpl :+
  jmp @next
: cmp #256+24
  bmi :+
  jmp @next
: lda g_y,x
  jsr Asr6s
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP
  sta spr_y
  ; the capture ring (in front: drawn first)
  lda g_st,x
  cmp #GST_CAUGHT
  beq :+
  lda g_cap,x
  beq :+
  jsr RingDraw
:
  ; the frame: 0/1 by t, 2 lit (shaking), 3-5 shrinking over the 15 caught frames
  lda g_k,x
  asl
  sta t0
  asl
  adc t0                     ; ×6
  sta t0
  lda g_st,x
  cmp #GST_CAUGHT
  bne @f
  lda g_ct,x
  ldy #3
  cmp #5
  bcc :+
  iny
  cmp #10
  bcc :+
  iny
: tya
  bra @fz
@f: lda g_lit,x
  beq :+
  lda frame                  ; the shake
  and #2
  dec a
  clc
  adc spr_x
  sta spr_x
  lda #2
  bra @fz
: lda g_t,x
  bpl :+
  jmp @next                  ; not out yet
: lsr
  lsr
  lsr
  and #1
@fz: clc
  adc t0
  phx
  sta t1
  asl
  tax
  lda g_tile,x
  sta spr_tile
  lda t1
  tax
  lda f:TAB_GFR,x
  and #$FF
  ldx #.loword(SPR_GHOSTS)
  ldy #^SPR_GHOSTS
  sty t7
  jsl FramePtr
  lda #$3800                 ; priority 3, palette 4 (lit by the beam's colour math)
  sta spr_attr
  lda #SPRM_16              ; (the ghosts' pieces: −7 … −1, −12 … −2)
  sta spr_m
  jsl DrawFrame
  plx
@next:
  inx
  inx
  cpx #MAXG*2
  beq :+
  jmp @g
: rtl
