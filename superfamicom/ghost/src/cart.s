; GHOST TRAIN (SFC) — the cart on its rails: bitbox/games/ghost/physics.js step(), the same rules in fixed point
; x: 24.8 in 4 bytes (c_x+1 = whole pixels), y: 10.6 (y × 64, as the rail tables), speeds 8.8.

K_VMIN = 179              ; 0.7
K_VMAX = 819              ; 3.2
K_SLOPE = 13              ; 0.05 (× 256)
K_JUMP = 1024             ; 4.0
K_GHOLD = 44              ; 0.17
K_GREL = 115              ; 0.45
K_GFALL = 72              ; 0.28
K_VFALL = 1280            ; 5
K_COYOTE = 6
K_BUFFER = 8
EV_JUMP = 1
EV_LAND = 2
EV_FORK = 4
EV_OFF = 8
EV_CLACK = 16

.segment "BSS"
c_x: .res 4
c_y: .res 2
c_vx: .res 2
c_vy: .res 2
c_rail: .res 2            ; rail × RAIL_SZ, or $FFFF in the air
c_coy: .res 2
c_buf: .res 2
c_jump: .res 2
c_air: .res 2
c_inv: .res 2
c_ev: .res 2              ; this step's events
c_s: .res 2               ; the slope under the cart (8.8)
in_bits: .res 2           ; this step's input: PAD bits held, and pressed in in_new
in_new: .res 2
c_want: .res 2
c_nx: .res 4
c_ny: .res 2
c_by: .res 2
c_best: .res 2
.segment "CODE"

; RailAt: X = rail offset, A = whole x, t5 = fraction (0-255) → A = y (10.6), c_s = slope. (x clamped to the rail)
RailAt:
  .a16
  .i16
  sec
  sbc rails,x                ; i = x - x0
  bpl :+
  lda #0
  stz t5
: sta t4
  lda rails+2,x
  sec
  sbc rails,x
  cmp t4
  bcs :+
  sta t4                     ; past the end: the last sample
  stz t5
: lda t4
  asl
  tay
  lda rails+15,x
  sta p2
  lda rails+16,x
  sta p2+1
  lda [p2],y
  sta t3                     ; y(i)
  iny
  iny
  lda [p2],y
  sec
  sbc t3                     ; y(i+1) - y(i)
  beq @flat
  ; + d × frac / 256 (|d| < 256)
  php
  bpl :+
  eor #$FFFF
  inc a
: A8
  sta WRMPYA
  lda t5
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  xba
  and #$FF
  plp
  bpl :+
  eor #$FFFF
  inc a
: clc
  adc t3
  sta t3
@flat:
  lda t4                     ; the slope at i (from the y table: pack.js keeps no slope table)
  jsr RailSlope
  sta c_s
  lda t3
  rts

; RailSlope: X = rail offset, A = i (on the rail) → A = the slope at i (8.8): (y(i+1) − y(i−1)) × 2 from the y table
; (× 64), or (y(1) − y(0)) × 4 at i = 0 — the browser's analytic slope within 2 / 256. Clobbers Y, p2.
RailSlope:
  .a16
  .i16
  asl
  tay
  lda rails+15,x
  sta p2
  lda rails+16,x
  sta p2+1
  iny
  iny
  lda [p2],y                 ; y(i+1)
  pha
  cpy #4
  bcc @f
  dey
  dey
  dey
  dey
  lda [p2],y                 ; y(i−1)
  eor #$FFFF
  sec
  adc 1,s
  ply
  asl
  rts
@f: dey
  dey
  lda [p2],y                 ; y(0)
  eor #$FFFF
  sec
  adc 1,s
  ply
  asl
  asl
  rts
RailSlopeL:
  jsr RailSlope
  rtl

; RailAtL: RailAt for the other banks (boss.s)
RailAtL:
  jsr RailAt
  rtl

; the rail offset for rail index A
RailOff:
  .a16
  asl                        ; (× 8 + × 16 on the stack: PickRail counts its candidates in t0)
  asl
  asl
  pha
  asl
  clc
  adc 1,s
  sta 1,s
  pla
  rts

; CartSpawn: A = spawn number (0 = start, 1.. = checkpoints)
CartSpawn:
  AI16
  asl
  asl
  inc a
  tay
  lda [spawns_p],y
  jsr RailOff
  sta c_rail
  iny
  iny
  lda [spawns_p],y
.ifdef START_X
  lda #START_RAIL            ; (a test build: start here)
  jsr RailOff
  sta c_rail
  lda #START_X
.endif
  stz c_x                    ; (the fraction and the sign byte cleared first: 16-bit stores; "sta c_x+1 / stz c_x"
  stz c_x+2                  ; zeroed x's low byte, the start at −200 came out at −256, off the rail's end)
  sta c_x+1
  and #$8000
  beq :+
  A8
  lda #$FF
  sta c_x+3
  A16
: lda st_cruise
  sta c_vx
  stz c_vy
  stz c_coy
  stz c_buf
  stz c_jump
  stz c_air
  lda #90
  sta c_inv
  ldx c_rail
  lda c_x+1
  stz t5
  jsr RailAt
  sta c_y
  rtl

; CartStep: one 60 Hz step with in_bits / in_new
CartStep:
  AI16
  stz c_ev
  ; the wanted speed
  lda st_cruise
  bit in_bits
  bpl :+
: ldx st_cruise
  lda in_bits
  bit #PAD_RIGHT
  beq :+
  ldx st_fast
  bra @w
: bit #PAD_LEFT
  beq @w
  ldx st_slow
@w: stx c_want
  lda in_new
  bit #PAD_JUMP
  beq :+
  lda #K_BUFFER
  sta c_buf
: lda c_rail
  bmi @air
  jmp OnRail
@air:
  jmp InAir

; vx += d × 0.03 (d = want - vx, ≈ d / 32 … the browser's 0.03); then the slope; clamp
OnRail:
  ldx c_rail
  lda c_x+1
  sta t5                     ; (low byte: the fraction is c_x)
  lda c_x
  and #$FF
  sta t5
  lda c_x+1
  jsr RailAt                 ; c_s
  lda c_want
  sec
  sbc c_vx
  jsr Asr5
  clc
  adc c_vx
  sta c_vx
  lda c_s
  ldx #K_SLOPE
  jsr MulS16                 ; s × 0.05 (8.8 × 8.8)
  lda m_r+1
  clc
  adc c_vx
  jsr ClampV
  sta c_vx
  ; a jump
  lda c_buf
  beq @move
  stz c_buf
  lda c_vx
  ldx c_s
  jsr MulS16
  sec
  sbc #K_JUMP
  sta c_vy
  lda #$FFFF
  sta c_rail
  lda #1
  sta c_jump
  stz c_air
  stz c_coy
  jsr VyToY
  jsr AddVx
  lda #EV_JUMP
  tsb c_ev
  rtl
@move:
  ; nx = x + vx
  lda c_x
  sta c_nx
  lda c_x+2
  sta c_nx+2
  lda c_vx
  clc
  adc c_nx
  sta c_nx
  lda c_nx+2
  adc #0
  sta c_nx+2
@end:
  ; past the rail's end?
  ldx c_rail
  lda c_nx+1
  cmp rails+2,x
  bmi @on
  ; the rails that go on from here
  lda rails+9,x
  and #$FF
  bne @next
  ; broken: fly off with the rail's own motion
  lda rails+2,x
  dec a
  ldy #255
  sty t5
  jsr RailAt
  lda c_vx
  ldx c_s
  jsr MulS16
  sta c_vy
  lda #$FFFF
  sta c_rail
  stz c_jump
  stz c_air
  lda #K_COYOTE
  sta c_coy
  ldx c_rail
  lda c_nx
  sta c_x
  lda c_nx+2
  sta c_x+2
  ldx c_best                 ; (unused)
  lda #EV_OFF
  tsb c_ev
  ; y: the rail's end height (the browser adds vy × the fraction of the step past it: under a pixel)
  rtl
@next:
  cmp #1
  beq @one
  lda #EV_FORK
  tsb c_ev
  jsr PickRail
  bra @set
@one:
  lda rails+10,x
  and #$FF
@set:
  jsr RailOff
  sta c_rail
  bra @end
@on:
  ; clack: a new 16 px block
  lda c_nx+1
  eor c_x+1
  and #$FFF0
  beq :+
  lda #EV_CLACK
  tsb c_ev
: lda c_nx
  sta c_x
  lda c_nx+2
  sta c_x+2
  lda c_x
  and #$FF
  sta t5
  lda c_x+1
  jsr RailAt
  sta c_y
  rtl

; at a fork (X = the rail): ↑ takes the one that climbs most, ↓ the one that drops most, else the main one → A = index
PickRail:
  .a16
  .i16
  lda rails+9,x
  and #$FF
  sta t0                     ; candidates
  stz t1                     ; k
  lda #$FFFF
  sta t2                     ; best index
  lda in_bits
  and #PAD_UP|PAD_DOWN
  sta t6
@k: txa
  clc
  adc t1
  tay
  lda rails+10,y
  and #$FF
  sta t3                     ; candidate index
  jsr RailOff
  tay
  lda rails+13,y             ; climb (− up)
  sta t4
  lda t2
  bmi @take                  ; the first
  lda t6
  bit #PAD_UP
  beq :+
  lda t4
  cmp t7
  bpl @skip
  bra @take
: bit #PAD_DOWN
  beq :+
  lda t4
  cmp t7
  bmi @skip
  beq @skip
  bra @take
: lda rails+8,y              ; neither: the main one
  and #1
  beq @skip
@take:
  lda t3
  sta t2
  lda t4
  sta t7
@skip:
  inc t1
  dec t0
  bne @k
  lda t2
  rts

; in the air
InAir:
  inc c_air
  lda c_coy
  beq @nc
  dec c_coy
  lda c_buf
  beq @nc
  stz c_buf
  stz c_coy
  lda c_vy
  bmi :+
  lda #0
: sec
  sbc #K_JUMP
  sta c_vy
  lda #1
  sta c_jump
  lda #EV_JUMP
  tsb c_ev
@nc:
  lda c_buf
  beq :+
  dec c_buf
: ; gravity: holding the jump on the way up makes it higher
  lda c_vy
  bpl @fall
  lda #K_GREL
  ldx c_jump
  beq @g
  ldx in_bits
  bit #0
  txa
  and #PAD_JUMP
  beq :+
  lda #K_GHOLD
  bra @g
: lda #K_GREL
  bra @g
@fall:
  lda #K_GFALL
@g: clc
  adc c_vy
  bmi :+
  cmp #K_VFALL
  bcc :+
  lda #K_VFALL
: sta c_vy
  ; vx eases to the wanted speed (≈ d × 0.008)
  lda c_want
  sec
  sbc c_vx
  jsr Asr7
  clc
  adc c_vx
  jsr ClampV
  sta c_vx
  ; nx, ny
  lda c_x
  clc
  adc c_vx
  sta c_nx
  lda c_x+2
  adc #0
  sta c_nx+2
  lda c_vy
  jsr Asr2
  clc
  adc c_y
  sta c_ny
  lda c_vy
  bpl :+
  jmp @fly
: ; landing: the highest rail under nx that the cart passed through this step
  lda #$7FFF
  sta c_by
  lda #$FFFF
  sta c_best
  ldx #0
  lda n_rails
  sta t6
@r: lda c_nx+1
  cmp rails,x
  bmi @nr
  cmp rails+2,x
  bpl @nr
  lda c_nx
  and #$FF
  sta t5
  lda c_nx+1
  phx
  jsr RailAt
  plx
  sta t0                     ; ry
  clc
  adc #2*64
  cmp c_y
  bmi @nr                    ; y > ry + 2
  lda c_ny
  cmp t0
  bmi @nr                    ; ny < ry
  lda t0
  cmp c_by
  bpl @nr
  sta c_by
  stx c_best
@nr: txa
  clc
  adc #RAIL_SZ
  tax
  dec t6
  bne @r
  lda c_best
  bpl :+
  jmp @fly
: ; landed
  sta c_rail
  lda c_nx
  sta c_x
  lda c_nx+2
  sta c_x+2
  lda c_by
  sta c_y
  stz c_vy
  stz c_jump
  stz c_coy
  lda #EV_LAND
  tsb c_ev
  lda c_buf
  beq @ld
  ; a buffered jump goes off at once
  stz c_buf
  ldx c_rail
  lda c_x
  and #$FF
  sta t5
  lda c_x+1
  jsr RailAt
  lda c_vx
  ldx c_s
  jsr MulS16
  sec
  sbc #K_JUMP
  sta c_vy
  lda #$FFFF
  sta c_rail
  lda #1
  sta c_jump
  stz c_air
  lda #EV_JUMP
  tsb c_ev
@ld:
  rtl
@fly:
  lda c_nx
  sta c_x
  lda c_nx+2
  sta c_x+2
  lda c_ny
  sta c_y
  rtl

; helpers (A16)
AddVx:
  lda c_x
  clc
  adc c_vx
  sta c_x
  lda c_x+2
  adc #0
  sta c_x+2
  rts
VyToY:
  lda c_vy
  jsr Asr2
  clc
  adc c_y
  sta c_y
  rts
ClampV:
  cmp #K_VMIN
  bpl :+
  lda #K_VMIN
: cmp #K_VMAX
  bmi :+
  lda #K_VMAX
: rts
Asr7:
  jsr Asr2
Asr5:
  jsr Asr2
  cmp #$8000
  ror
Asr2:
  cmp #$8000
  ror
  cmp #$8000
  ror
  rts
