; GHOST TRAIN (SFC) — the bosses (game.js bossStart … bossDie, claude/sfc-ghost-spec.md §14)
; Code in bank $82 (CODE2): called with jsl; the data bank is $80 on entry and on return.
;
; The loop: past bossX the course repeats every lap (st_lap). While the boss lives, the cart passing bossX + 3 lap slides
; everything back 2 laps (shiftWorld); once it is dead the world skips ahead to near the station. The layers keep
; scrolling smoothly through a shift: WorldShift moves their scroll offset (ll_xoff) the other way, and the world's
; source columns with it (ll_coff; its laps are copies of each other and 2 lap is a multiple of 8).

B_NONE = 0
B_FIGHT = 1
B_DEAD = 2

RDMPYH = $4217
BMISS = 12                  ; pieces wanted and not in VRAM, a frame (the first BLOAD are loaded)
BLOAD = 6
BL_MORE = 14                ; BossUpload: the cells of a new pose, up to this many a frame (while vq_bytes < BL_BUD)
BL_BUD = 2200
BL_LATE = 70                ; BossUpload: past this line, one piece a frame
BSLOTS = 96
NPH = 6                     ; the flutter's phases (tools/extract-boss.js)
BSHOT = 5
OT_BTX = 480                ; the boss's text: the bar's 16 tiles, then letters (tools/pack.js bossText)
A_B5 = $3A00                ; priority 3, palette 5 (the boss's own)
A_B4 = $3800                ; palette 4 (the ghosts' first: its colours the boss shares)
; poses (tools/extract-boss.js order)
RP_HAT = 60
RP_JB = 65                  ; + 4 × colour: jb, jw l, jw m, shot
RP_BANG = 77
RP_MARK = 79
RP_CELL = 83
; KING CUCKOO's poses: the body 0-3 (red eyes × 2 + door open), then the small ones
CK_MH = 4                   ; + 2 × the minute hand's angle (12)
CK_HH = 5                   ; + 2 × the hour hand's
CK_ROD = 28                 ; + slant (12)
CK_BL = 40                  ; the bob: live, wincing, lit, dark, dark wincing
CK_BW = 41
CK_BF = 42
CK_BD = 43
CK_BE = 44
CK_WC = 45                  ; a weight's chain
CK_WK = 46                  ; a weight's cone (16 + d below the chain's top)
CK_DN = 47
CK_TW = 48
CK_PR = 49                  ; + out / 2 − 1
CK_BIRD = 56                ; + beak open
CK_COG = 58                 ; + turn (8)
CK_CB = 66                  ; + its light (0-6)
CK_PTR = 73
CK_LIT = 74
CK_CK = 75
CK_CELL = 76

.segment "ZEROPAGE"
bo_gr: .res 2               ; 1 = the capture rings' slots are the boss's too
bo_oo: .res 2               ; BossPose: the OAM offset
bo_barh: .res 2             ; BarDraw: the hp its fill is for
bo_pk: .res 2               ; PoolSlots: the kinds and radii wanted at its last pass
bo_pr: .res 2
bo_oxb: .res 2              ; BossPose: the origin − 128, bo_shy + 128
bo_oyb: .res 2
bo_shyb: .res 2
bo_fo: .res 2               ; BodyDraw: or'ed into the cells' attributes (the flash: palette 4 → 5)
ck_ph: .res 2               ; KING CUCKOO: the pendulum's phase (8.8 steps)
ck_pa: .res 2               ;   its angle (8.8 steps, signed)
ck_sn: .res 2                ;   sin, cos of it (× 256)
ck_cs: .res 2
ck_bx: .res 2               ;   the bob about the pivot (px)
ck_by: .res 2
ck_cog: .res 2              ;   cogs still to kick on this hour
ck_cogt: .res 2             ;   the hour's frame of the last
ck_tt: .res 2               ;   "CUCKOO!": frames left, x, y (world, 12.4)
ck_tx: .res 2
ck_ty: .res 2
ck_fl: .res 2               ;   1: OBJ palette 5 is the white one

.segment "BSS"
bo_k: .res 2                 ; the stage's boss: 0 none, 1 ring, 2 clock, 3 storm, 4 manor
bo_on: .res 2                ; B_NONE until the cart reaches bossX, B_FIGHT, B_DEAD
bo_wait: .res 2              ; 1 = after a miss: waits until the cart is past bossX again (bossReset)
bo_st: .res 2
bo_t: .res 2
bo_t2: .res 2                ; frames since it fell
bo_hp: .res 2                ; ×16 (the beam takes 16 a frame)
bo_max: .res 2
bo_keep: .res 2              ; after a continue: 1 = the fight as BossSnapL kept it (BossStart)
bo_hit: .res 2
bo_cyc: .res 2
bo_sx: .res 2               ; on screen (12.4, the browser's B.sx − 36: the cart sits at 64 here, 100 there)
bo_sy: .res 2               ; (12.4, the browser's B.sy: world lines; drawn 16 lower, OBJ_TOP)
bo_wx: .res 2               ; in the world (whole pixels), this step
bo_wy: .res 2
bo_wind: .res 2
bo_nth: .res 2
bo_pend: .res 2
bo_kill: .res 2             ; a shot hit the cart this step
bo_cc: .res 2               ; frames mod 360 (the battery's drop)
bq0: .res 2                 ; scratch
bq1: .res 2
bq2: .res 2                 ; RingStep: fast (under half its life)
bq3: .res 2
bq4: .res 2
bq5: .res 2
bq6: .res 2
bq7: .res 2
bq8: .res 2
bq9: .res 2
bqa: .res 2
bqb: .res 2
bqc: .res 2
bqd: .res 2
bqe: .res 2
bqf: .res 2
bqg: .res 2
bqh: .res 2
bqi: .res 2
bqj: .res 2
bqk: .res 2
bqx: .res 2
bqy: .res 2
bo_pal: .res 2              ; 1 = OBJ palette 5 holds the boss's colours
bo_txt: .res 2              ; 1 = the text tiles are in VRAM
bo_ox: .res 2               ; BossPose: the origin on screen (whole pixels)
bo_oy: .res 2
bo_pc: .res 4               ; its pieces (long)
bo_pp: .res 4               ; its poses (long)
bo_pl: .res 4               ; its palette (long)
bo_tx: .res 4               ; its text tiles (long)
bo_ntx: .res 2
bo_nmiss: .res 2
bo_mc: .res 2               ; BossPose: its pieces not drawn for want of VRAM (reset by who wants to know)
bo_miss: .res 2*BMISS
bo_ns: .res 2               ; cache slots × 2
bo_gp: .res 2               ; 1 = the ghost pool's pieces past s_keep are slots too
bo_gc: .res 2               ; 1 = the checkpoint's pieces are slots too
bo_shy: .res 2              ; BossPose: pieces above this dy are shifted bo_shx (the hat's tilt), and above bo_shy2 by bo_shx2
bo_shx: .res 2
bo_shy2: .res 2
bo_shx2: .res 2
bo_nfree: .res 2            ; free slots × 2 (sl_free)
bo_nsm: .res 2              ; small pieces in VRAM × 2 (sm_list)
bo_nq: .res 2               ; cells queued × 2 (bo_q)
bo_pose: .res 2             ; the body's pose now ($FFFF none yet)
bo_cd: .res 4               ; its cells (long: tools/pack.js)
bo_nc: .res 2               ; cells × 2
bo_bx: .res 2               ; the box's top left about the boss
bo_by: .res 2
bo_cut: .res 2              ; offsets in the cells' record: the CUT table, the pose table
bo_pt: .res 2
bo_barw: .res 2             ; the bar's fill drawn in bo_bar ($FFFF: build it)
bo_nbar: .res 2             ; sprites in bo_bar
bo_e: .res 2                ; BossPose: entries left
bo_y: .res 2                ;   the entry's offset
bo_pc0: .res 2              ;   its piece
bo_at: .res 2               ;   its attribute
; the boss's shots (balls, the battery): k 0 none 1 ball 2 cell
sh_k: .res 2*BSHOT
sh_t: .res 2*BSHOT
sh_x: .res 2*BSHOT
sh_xf: .res 2*BSHOT          ; 1/256
sh_y: .res 2*BSHOT
sh_yf: .res 2*BSHOT          ; 1/1024
sh_vx: .res 2*BSHOT          ; 8.8
sh_vy: .res 2*BSHOT          ; 1/1024
sh_g: .res 2*BSHOT           ; 1/1024
sh_c: .res 2*BSHOT           ; the colour (0-2); the battery: its x on screen (12.4)
sh_lx: .res 2*BSHOT          ; where it comes down ($8000 none) and the rail there
sh_ly: .res 2*BSHOT
sh_cap: .res 2*BSHOT

.segment "HIBSS"
bo_bwait: .res 2             ; the body hidden until its first pose is all in (CacheInit: a boss coming in)
bo_nnm: .res 2             ; the name's sprites in bo_bar
bo_own: .res 48             ; PoolSlots: the owner of each slot of the pool (scratch)
bo_giv: .res 48             ; 1 = the slot is the boss's
bo_lim: .res 2               ; BossPose: the sprites it may fill OAM to (128; less to keep room for what comes after)
bo_lim1: .res 2              ;   + 1
pc_slot: .res 2*512         ; a small piece → its slot × 2 + 2 (0 = not in VRAM)
pc_attr: .res 2*512         ;   its OAM word (tile | attributes; 0 = not in VRAM)
pc_used: .res 2*512         ;   the frame it was last drawn
sl_piece: .res 2*BSLOTS     ; slot → its small piece
sl_tile: .res 2*BSLOTS      ; its OBJ tile
sl_free: .res 2*BSLOTS      ; the free slots (× 2), a stack
sm_list: .res 2*BSLOTS      ; the small pieces in VRAM
bc_pos: .res 2*64            ; a cell: dy << 8 | dx from the box's top left
bc_tile: .res 2*64           ;   what its sprite shows (tile | attr), 0 = nothing
bc_slot: .res 2*64           ;   its slot × 2 ($FFFF none)
bc_have: .res 2*64           ;   the piece in it (bit 15: palette A), $FFFF none
bc_want: .res 2*64           ;   the piece the pose wants
bc_q: .res 2*64              ;   1 = queued
bo_q: .res 2*64             ; the cells to load (× 2), in order
bc_vi: .res 2*64             ;   its place in bo_vtile × 2 ($FFFF: not in the list)
PATH_N = 230
path_x: .res 2*PATH_N       ; the cart's x frame by frame from ps_snap if left to ride (cartPath), while its speed eases
ps_n: .res 2                ; the frames in path_x; the ride goes on from (ps_w, ps_f, ps_v):
ps_w: .res 2                ;   x (whole px)
ps_f: .res 2                ;   its fraction
ps_v: .res 2                ;   the speed (8.8)
ps_st: .res 2               ; 1: the speed is steady (the rest is a straight line)
ps_snap: .res 2             ; the frame path_x starts at
bt_maps: .res 128           ; the text maps 'p', 'm' (ASCII − 32 → tile − OT_SM)
bt_name: .res 24            ; the bar's name, the entrance pop, the fall pop
bt_in: .res 24
bt_fall: .res 24
bo_pbuf: .res 32            ; the palette while it fades
bo_bar: .res 4*32           ; the bar's sprites (OAM words)
bo_vd: .res 2               ; the cells' tiles changed: the list below to build again
bo_vn: .res 2               ; the cells that show something × 2
bo_bw: .res 2               ; the box's width (the last cell's dx + 16)
bo_vpos: .res 2*64          ; their places and tiles, in the cells' order
bo_vtile: .res 2*64

.segment "CODE2"

; BossLoad (StageBegin): the stage's boss (pack.js: st_flags bits 4-6) and where its pictures are
BossLoad:
  AI16
  lda #.loword(-128)
  sta bo_shy
  sta bo_shy2
  stz bo_shyb
  stz bo_on
  stz bo_keep
  stz bo_wait
  stz bo_pal
  stz ck_fl
  stz ck_tt
  stz bo_txt
  stz bo_nmiss
  jsr ShotsOff
  lda st_flags
  lsr
  lsr
  lsr
  lsr
  and #7
  sta bo_k
  bne :+
  rtl
: dec a
  asl
  asl
  sta t0
  asl
  asl
  adc t0
  tax                        ; × 20: its BOSS_TAB record
  lda f:BOSS_TAB+2,x         ; (a boss not made yet: none, the course runs on to the station)
  and #$FF
  bne :+
  stz bo_k
  rtl
: lda f:BOSS_TAB,x
  sta bo_pc
  lda f:BOSS_TAB+2,x
  and #$FF
  sta bo_pc+2
  lda f:BOSS_TAB+3,x
  sta bo_pp
  lda f:BOSS_TAB+5,x
  and #$FF
  sta bo_pp+2
  lda f:BOSS_TAB+6,x
  sta bo_pl
  lda f:BOSS_TAB+8,x
  and #$FF
  sta bo_pl+2
  lda f:BOSS_TAB+9,x
  sta bo_tx
  lda f:BOSS_TAB+11,x
  and #$FF
  sta bo_tx+2
  lda f:BOSS_TAB+15,x
  and #$FF
  sta bo_ntx
  lda f:BOSS_TAB+16,x
  sta bo_cd
  lda f:BOSS_TAB+18,x
  and #$FF
  sta bo_cd+2
  ; the maps and the three strings into RAM (the pops read them there)
  lda f:BOSS_TAB+12,x
  sta p1
  lda f:BOSS_TAB+14,x
  and #$FF
  sta p1+2
  ldy #0
  A8
: lda [p1],y
  tyx
  sta f:bt_maps,x
  iny
  cpy #128
  bne :-
  ldx #0
: lda [p1],y
  sta f:bt_name,x
  iny
  inx
  cmp #0
  bne :-
  ldx #0
: lda [p1],y
  sta f:bt_in,x
  iny
  inx
  cmp #0
  bne :-
  ldx #0
: lda [p1],y
  sta f:bt_fall,x
  iny
  inx
  cmp #0
  bne :-
  A16
  rtl

ShotsOff:
  .a16
  ldx #0
: stz sh_k,x
  inx
  inx
  cpx #BSHOT*2
  bne :-
  rts

; BossRespawn (SpawnAt): the layers' loop offsets back to 0 (the camera jumps anyway); a live boss waits for the cart
; to come round to bossX again, then starts over its entrance (bossReset). The stage card may have used the tiles
; and the palette: the cache starts empty again.
BossRespawn:
  AI16
  ldx #0
: stz ll_xoff,x
  stz ll_coff,x
  inx
  inx
  cpx #LL_N*2
  bne :-
  jsr ShotsOff
  jsr StormInit
  stz bo_pal
  stz ck_fl
  stz ck_tt
  stz bo_txt
  stz bo_nmiss
  stz bo_wind
  stz bo_pend
  lda bo_gr                  ; (the capture rings' slots held boss pieces: drawn again)
  beq :++
  ldx #0
: stz rs_key,x
  inx
  inx
  cpx #RS_MAX*2
  bne :-
  stz bo_gr
: lda bo_on
  beq @r
  jsr CacheInit
  lda bo_on
  cmp #B_FIGHT
  bne @r
  jsr BossHeal               ; (こあ 2026-12-17: a little back after a miss; ARCADE all of it)
  lda #1
  sta bo_wait
  stz bo_st
  stz bo_t
  lda #324*16
  sta bo_sx
  lda bo_k
  cmp #4
  bne @r
  jsr ManorReset
@r: rtl

; BossStep (StepPlay, after the ghosts): start, the boss's own step, its shots, the loop
BossStep:
  AI16
  stz bo_kill
  lda bo_k
  bne :+
  rtl
: lda bo_on
  bne @on
  lda c_x+1                  ; bossStart at bossX
  sec
  sbc st_bossx
  bmi @r
  lda #B_FIGHT
  sta bo_on
  jsr BossStart
@r: rtl
@on:
  cmp #B_FIGHT
  beq :+
  jmp @dead
: lda bo_wait
  beq :++
  lda c_x+1
  sec
  sbc st_bossx
  bpl :+
  jmp @loop
: stz bo_wait
  MUS MUS_BOSS               ; (after a miss: the cart past bossX again)
: inc bo_t
.ifdef BOSS_KILL
  lda bo_t                   ; (a test build: the boss falls BOSS_KILL frames into the fight)
  cmp #BOSS_KILL
  bne :+
  jsr BossDie
  rtl
:
.endif
  lda bo_hit
  beq :+
  dec bo_hit
: ; a battery let down when the light runs low (every 360 frames, at 200)
  inc bo_cc
  lda bo_cc
  cmp #360
  bcc :+
  stz bo_cc
: cmp #200
  bne :+
  lda bat+1
  and #$FF
  cmp #70
  bcs :+
  jsr CellDrop
: lda bo_k
  cmp #1
  bne :+
  jsr RingStep
  bra :++
: cmp #2
  bne :+
  jsr ClockStep
  bra :++
: cmp #3
  bne :+
  jsr StormStep
  bra :++
: cmp #4
  bne :+
  jsr ManorStep
: jsr ShotsStep
  lda bo_on
  cmp #B_FIGHT
  bne @r2
@loop:
  ; past bossX + 3 lap: back 2 laps
  lda st_lap
  asl
  adc st_lap
  adc st_bossx
  sta t0
  lda c_x+1
  sec
  sbc t0
  bmi @r2
  lda st_lap
  asl
  eor #$FFFF
  inc a
  jsr WorldShift
@r2: rtl
@dead:
  inc bo_t2
  lda bo_t2                  ; (bossDie: 2.5 s later the stage's music again)
  cmp #150
  bne :+
  jsl SndStage
: jsr ShotsStep              ; (the battery still comes down)
  rtl

; BossSnapL (CONTINUE? → yes, before the stage is loaded again): the boss as it was (the browser's spawnAt keeps
; it): BossKeepL after BossLoad: a fallen boss stays fallen; one in the fight comes back as it was (BossStart: bo_keep)
; less BossHeal's tenth, but ARCADE's from the start
ou_pp = $7FDE46              ; (BossOuchP: the miss's extra slots given)
ou_only = $7FDE48            ; (PoolSlots for a miss's close-up)
ck_lp = $7FDE4A              ; (a cog's last picture drawn, per shot: BSHOT words)
ck_n = $7FDE54
bk_on = $7FDE60              ; (bank $7F's spare block, after ouch.s's)
bk_hp = $7FDE62
bk_mh = $7FDE64              ; THE MANOR: windows left, whole (bits), their light
bk_mw = $7FDE66
bk_wc = $7FDE68
BossSnapL:
  AI16
  lda bo_on
  sta f:bk_on
  lda bo_hp
  sta f:bk_hp
  lda mn_hp
  sta f:bk_mh
  lda mn_win
  sta f:bk_mw
  ldx #0
: lda f:mn_wc,x
  sta f:bk_wc,x
  inx
  inx
  cpx #6
  bne :-
  rtl
BossKeepL:
  AI16
  lda f:bk_on
  cmp #B_DEAD
  bne :+
  sta bo_on
  lda #200                   ; (its music change long past)
  sta bo_t2
  rtl
: cmp #B_FIGHT
  bne @r
  lda f:gm                   ; (ARCADE: full again)
  cmp #GM_ARCADE
  beq @r
  lda #1
  sta bo_keep
@r: rtl

; BossHeal: the fight again after a miss or a continue (こあ 2026-12-17, every machine alike; bitbox-ghost-spec): NORMAL
; and EASY keep what was taken and get a tenth of the most back (THE MANOR: a broken window stays broken, a whole one's
; light a tenth back; at bay its eye a tenth); ARCADE starts full
BossHeal:
  .a16
  lda f:gm
  cmp #GM_ARCADE
  bne @nh
  lda bo_k                   ; ARCADE: all of it (THE MANOR: three windows, no light on them, the eye whole)
  cmp #4
  bne @full
  lda #3
  sta mn_hp
  lda #7
  sta mn_win
  lda #0
  sta f:mn_wc
  sta f:mn_wc+2
  sta f:mn_wc+4
  bra @full
@nh: lda bo_k
  cmp #4
  bne @tenth
  lda mn_hp                  ; THE MANOR running: the whole windows' light a tenth (75: 7.5 → 8) back
  beq @tenth                 ; (at bay: the eye a tenth)
  ldx #0
@w: lda mn_win
  and f:BIT_3,x
  beq @wn
  lda f:mn_wc,x
  sec
  sbc #8
  bcs :+
  lda #0
: sta f:mn_wc,x
@wn: inx
  inx
  cpx #6
  bne @w
  rts
@tenth:
  lda bo_max
  sta WRDIVL
  A8
  lda #10
  sta WRDIVB
  A16
  nop
  nop
  nop
  nop
  nop
  nop
  nop
  nop
  lda RDDIVL
  clc
  adc bo_hp
  cmp bo_max
  bcc :+
@full: lda bo_max
: sta bo_hp
  rts

BossStart:
  .a16
  MUS MUS_BOSS               ; (bossStart: Chip.stop(); Chip.play('boss'); Chip.sfx('roar'))
  SFX SFX_ROAR
  stz bo_st
  stz bo_t
  stz bo_t2
  stz bo_hit
  stz bo_cyc
  stz bo_wind
  stz bo_pend
  stz ck_ph
  stz ck_pa
  stz ck_tt
  stz ck_cog
  lda #324*16                ; (the browser's 360)
  sta bo_sx
  lda #50*16
  sta bo_sy
  jsr StormInit
  lda bo_k
  cmp #3
  bne :+
  lda #344*16                ; (THUNDERHEAD: 380, at 20)
  sta bo_sx
  lda #20*16
  sta bo_sy
: lda bo_k
  cmp #4
  bne :+
  jsr ManorInit
: lda bo_k
  asl
  tax
  jsl BossHpL                ; (by the mode: mode.s)
  sta bo_hp
  sta bo_max
  lda bo_keep                ; (after a continue: as it was, and a little back)
  beq @nk
  stz bo_keep
  lda f:bk_hp
  sta bo_hp
  lda bo_k
  cmp #4
  bne @kh
  lda f:bk_mh                ; (THE MANOR: its windows, their light; running, or at bay with none left)
  sta mn_hp
  lda f:bk_mw
  sta mn_win
  ldx #0
: lda f:bk_wc,x
  sta f:mn_wc,x
  inx
  inx
  cpx #6
  bne :-
  lda #324*16                ; (in from the right, as after a miss)
  sta bo_sx
  jsr ManorReset
@kh: jsr BossHeal
@nk:
  jsr EnBoss                 ; (the tiles past the ghosts' pool are the boss's now)
  jsr CacheInit
  ; its name, over the middle of the screen
  lda cam_x+2
  clc
  adc #124
  tax
  lda cam_y+2
  clc
  adc #70
  tay
  lda #PK_BIN
  jsl PopAddL
  rts
; hit points (game.js bossStart, NORMAL), ×16
B_HP: .word 210*16, 360*16, 400*16, 120*16


; WorldShift: A = dx (signed; the browser's shiftWorld): the cart, the camera and everything in the world move by dx,
; the layers' offsets by −dx (so nothing seen jumps)
WorldShift:
  .a16
  .i16
  pha
  jsl AhDropAll              ; (the columns coming in ahead: out first, under their old records)
  pla
  sta t6
  ; the cart (whole pixels in c_x+1, sign in c_x+3) and the camera
  clc
  adc c_x+1
  sta c_x+1
  lda t6
  clc
  adc cam_x+2
  sta cam_x+2
  ; on a rail: the same piece of rail dx away
  lda c_rail
  cmp #$FFFF
  beq @air
  tax
  lda rails,x
  clc
  adc t6
  sta t0
  ldx #0
  ldy n_rails
@rl: lda rails,x
  cmp t0
  beq @rf
  txa
  clc
  adc #RAIL_SZ
  tax
  dey
  bne @rl
  bra @air
@rf: stx c_rail
@air:
  ; ghosts, pops, sparks
  ldx #0
@g: lda g_st,x
  beq :+
  lda g_x,x
  clc
  adc t6
  sta g_x,x
: inx
  inx
  cpx #MAXG*2
  bne @g
  ldx #0
@p: lda pop_t,x
  beq :+
  lda pop_x,x
  clc
  adc t6
  sta pop_x,x
: inx
  inx
  cpx #MAXPOP*2
  bne @p
  ldx #0
@f: lda fx_t,x
  beq :+
  lda fx_x,x
  clc
  adc t6
  sta fx_x,x
: inx
  inx
  cpx #MAXFX*2
  bne @f
  ldx #0
@s: lda sh_k,x
  beq :+
  lda sh_x,x
  clc
  adc t6
  sta sh_x,x
  lda sh_lx,x
  cmp #$8000
  beq :+
  clc
  adc t6
  sta sh_lx,x
: inx
  inx
  cpx #BSHOT*2
  bne @s
  lda bo_k                   ; (THUNDERHEAD's strikes)
  cmp #3
  bne :+
  jsr StormShift
:
  ; the layers: the world exactly (its source columns too), mid and far at their parallax
  lda ll_xoff
  sec
  sbc t6
  sta ll_xoff
  lda t6
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  eor #$FFFF
  inc a
  clc
  adc ll_coff
  sta ll_coff
  jsl RwInval
  ldx #2
  jsr ParOff
  ldx #4
  jsr ParOff
  jmp PathStart              ; (the cart's ride from its new place)

; ParOff: X = layer×2 (mid / far): its offset by −dx at its parallax (LayerX's factors). A layer that repeats needs
; nothing else; the long mid strip (stage flag 8) takes its source columns back by whole 640 px cycles, the nearest
; to its offset (the strip repeats the 640 px picture away from the set pieces)
ParOff:
  .a16
  phx
  ldy #90
  cpx #2
  bne :+
  lda st_flags
  and #4
  beq :++
: ldy #38
: lda t6
  jsr MulF2
  plx
  eor #$FFFF
  inc a
  clc
  adc ll_xoff,x
  sta ll_xoff,x
  lda ll_cyc,x
  bne @d
  ; coff = −(nearest multiple of 640 to xoff) / 8 … in columns, kept as a multiple of 80
  lda ll_xoff,x
  stz t0
  bmi @neg
@pl: cmp #320
  bcc @set
  sec
  sbc #640
  pha
  lda t0
  sec
  sbc #80
  sta t0
  pla
  bra @pl
@neg: cmp #.loword(-320)
  bcs @set
  clc
  adc #640
  pha
  lda t0
  clc
  adc #80
  sta t0
  pla
  bra @neg
@set: lda t0
  eor #$FFFF
  inc a
  sta ll_coff,x
@d: rts

; MulF2: A (signed 16) × Y (0-127) / 256 → A (game.s MulF, for this bank)
MulF2:
  .a16
  .i16
  A8
  sta M7A
  xba
  sta M7A
  tya
  sta M7B
  A16
  lda MPYL+1
  rts

; ---- the fall ----
; BossDie (bossDie): the ghosts about are caught, the shots gone, the points and the confetti at (bo_wx, bo_wy + 18),
; then skip ahead so the station comes soon. The browser jumps to the fifth lap; here the jump is a whole number of
; 2 laps (the world's tiles repeat only every 2 laps): the most that still leaves the cart 200 px short of the station
BossDie:
  .a16
  .i16
  jsl SndStop
  SFX SFX_BOSSDIE
  lda #B_DEAD
  sta bo_on
  stz bo_t2
  stz bo_wind
  jsr ShotsOff
  ldx #0
@g: lda g_st,x
  beq :+
  cmp #GST_CAUGHT
  beq :+
  lda #GST_CAUGHT
  sta g_st,x
  stz g_ct,x
: inx
  inx
  cpx #MAXG*2
  bne @g
  ; the points (BCD) and their pop
  lda bo_k
  asl
  asl
  tax
  sed
  clc
  lda score
  adc f:B_PTS-4,x
  sta score
  lda score+2
  adc f:B_PTS-2,x
  sta score+2
  cld
  phx
  jsl LifeCheckL
  plx
  lda f:B_PTS-4,x
  sta t0
  lda f:B_PTS-2,x
  sta t1
  lda bo_wy
  sec
  sbc #2
  tay
  ldx bo_wx
  lda #PK_NUMG
  jsl PopAddL
  ; the confetti
  ldy #0
@c: phy
  tyx
  lda f:CONF_C,x
  and #$FF
  sta bqx
  lda #6
  sta t0
  lda bo_wy
  clc
  adc #18
  tay
  ldx bo_wx
  lda bqx
  jsl SparksL
  ply
  iny
  cpy #5
  bne @c
  lda bo_wy
  sec
  sbc #22
  tay
  ldx bo_wx
  lda #PK_BFALL
  jsl PopAddL
  lda #30
  sta shake
  ; skip ahead
  stz t2                     ; the jump so far
  lda st_goal
  sec
  sbc #200
  sec
  sbc c_x+1
  sta t1                     ; room left
  lda st_lap
  asl
  sta t0
@l: lda t1
  sec
  sbc t0
  bmi @go
  sta t1
  lda t2
  clc
  adc t0
  sta t2
  bra @l
@go: lda t2
  beq :+
  jsr WorldShift
: rts
; (bossDie: 10000 / 15000 / 18000 / 20000, BCD low word, high word)
B_PTS: .word $0000, $0001, $5000, $0001, $8000, $0001, $0000, $0002
CONF_C: .byte SC_M, SC_X, SC_L, SC_S, SC_H

; ---- MR. MIDNIGHT (game.js stepRing) ----
RingStep:
  .a16
  .i16
  ; the cart on screen (world lines) and his target height: above it, never above −6, rocking slowly
  lda c_y
  jsr BAsr6
  sec
  sbc cam_y+2
  sec
  sbc #108
  ldx bo_st
  cpx #2
  bne :+
  clc
  adc #108-86
: cmp #.loword(-6)
  bpl :+
  lda #.loword(-6)
: sta bq0                    ; ty without the rock
  lda bo_t
  ldy #$0105                 ; t / 40
  jsr Ang
  jsr SinA
  ldy #8
  ldx bo_st
  cpx #2
  bne :+
  ldy #3
: jsr MulF2
  clc
  adc bq0
  asl
  asl
  asl
  asl
  sta bq0                    ; ty (12.4)
  lda #184*16                ; tx: 220 / 178 in the browser
  ldx bo_st
  cpx #2
  bne :+
  lda #142*16
: sta bq1
  lda bo_st
  bne @fly
  ; entering: eases in (0.04), at its height
  lda bq1
  sec
  sbc bo_sx
  ldy #10
  jsr MulF2
  clc
  adc bo_sx
  sta bo_sx
  lda bq0
  sta bo_sy
  jsr RingWhere
  lda bo_t
  cmp #91
  bcc :+
  lda #1
  sta bo_st
  stz bo_t
: rts
@fly:
  ; sways about the target (sin(t / 70) × 24, or 6 with the hat up), easing 0.06 / 0.08
  lda bo_t
  ldy #$0095
  jsr Ang
  jsr SinA
  ldy #24
  ldx bo_st
  cpx #2
  bne :+
  ldy #6
: jsr MulF2
  asl
  asl
  asl
  asl
  clc
  adc bq1
  sec
  sbc bo_sx
  ldy #15
  jsr MulF2
  clc
  adc bo_sx
  sta bo_sx
  lda bq0
  sec
  sbc bo_sy
  ldy #20
  jsr MulF2
  clc
  adc bo_sy
  sta bo_sy
  jsr RingWhere
  ; fast: under half its life
  stz bq2
  lda bo_max
  lsr
  cmp bo_hp
  beq :+
  bcc :+
  inc bq2
: lda bo_st
  cmp #2
  bne :+
  jmp @open
:
  ; ---- hat down: the tricks ----
  ; a throw is announced 26 frames ahead (the wind-up): at t 40, at 125 (92 when fast), and when fast at 145
  lda bo_t
  cmp #40-26
  beq @wind
  ldx #125-26
  ldy bq2
  bne @w92
  pha                        ; (EASY: the 2nd throw only when fast)
  lda f:d_hard
  beq @w0
  pla
  bra @wc
@w0: pla
  bra @n3
@w92: ldx #92-26
@wc: stx t0
  cmp t0
  beq @wind
@n3:
  ldy bq2
  beq @nw
  pha
  lda f:d_hard
  tay
  pla
  cpy #0
  beq @nw
  cmp #145-26
  bne @nw
@wind:
  SFX SFX_HAT
  jsr PathStart              ; (the cart's ride from now, made over the wind-up's frames)
  lda #26
  sta bo_wind
  ldx #0
  lda bo_t
  cmp #60
  bcc :+
  inx
  cmp #130
  bcc :+
  inx
: stx bo_nth
@nw:
  lda bo_wind
  beq :+
  dec bo_wind
  bne :+
  jsr RingThrow
: ; the popcorn waits in the cape (from t 165, 128 when fast) until a long run of whole rail is ahead
  jsr RingPendAt
  bcc :+
  lda #1
  sta bo_pend
  jsr PathStart
: lda #12
  jsr PathStep
  lda bo_pend
  beq :+
  lda bo_t
  and #3
  bne :+
  jsr PopClear
  bcc :+
  stz bo_pend
  SFX SFX_CAPE
  jsr RingPops
: ; the hat comes up after 190 frames (150 when fast; 30 more while the popcorn waits)
  ldx #190
  lda bq2
  beq :+
  ldx #150
: txa
  ldy bo_pend
  beq :+
  clc
  adc #30
: cmp bo_t
  bcs :+
  lda #2
  sta bo_st
  stz bo_t
  stz bo_pend
  SFX SFX_HAT
: rts
@open:
  ; ---- hat up: his face is the weak point ----
  lda bo_wx
  sta t0
  lda bo_wy
  clc
  adc #18
  sta t1
  lda #12
  sta t2
  ldx #0
  jsl InBeamL
  bcs :+
  jmp @dark
: lda bo_hp
  sec
  sbc f:EZ+EZ_H12           ; (EASY × 1.2)
  sta bo_hp
  lda #4
  sta bo_hit
  jsl SndHit6
  lda frame
  and #3
  bne @dark
  lda #2
  sta t0
  lda frame                  ; ± 10 about the face
  asl
  asl
  asl
  eor frame
  and #15
  clc
  adc bo_wx
  sec
  sbc #8
  tax
  lda bo_wy
  clc
  adc #18
  tay
  lda #SC_L
  jsl SparksL
@dark:
  lda bo_hp
  beq :+
  bpl :++
: jmp BossDie
: ldx #88                   ; (2026-12-18 eased: 78 / 64 / 110 → 88 / 72 / 116)
  lda bq2
  beq :+
  ldx #72
: lda f:d_hard
  bne :+
  ldx #130                   ; (EASY: a longer look at his face; 116 until 2026-12-19)
: txa
  cmp bo_t
  bcs :+
  lda #1
  sta bo_st
  stz bo_t
  inc bo_cyc
: rts

; RingWhere: bo_wx / bo_wy from bo_sx / bo_sy
RingWhere:
  .a16
  lda bo_sx
  jsr BAsr4
  clc
  adc cam_x+2
  sta bo_wx
  lda bo_sy
  jsr BAsr4
  clc
  adc cam_y+2
  sta bo_wy
  rts

; ---- KING CUCKOO (game.js stepClock, cogLaunch) ----
; bo_st: 0 enter, 1 swing (the bob is the weak point), 2 chime (the cuckoo kicks cogs down the rail)
ClockStep:
  .a16
  .i16
  ; the "CUCKOO!" pop (50 frames, rising 0.4 a frame for the first 25)
  lda ck_tt
  beq :+
  dec ck_tt
  cmp #27
  bcc :+
  lda frame
  and #1
  clc
  adc #6
  eor #$FFFF
  sec
  adc ck_ty
  sta ck_ty
:
  ; fast: under half its life
  stz bq2
  lda bo_max
  lsr
  cmp bo_hp
  beq :+
  bcc :+
  inc bq2
: ; the pendulum: a free swing (2π / 120 a frame, 0.8 rad; fast 2π / 96, 0.95), held still a moment on the hour
  lda bo_st
  cmp #2
  bne @sw
  lda ck_pa                  ; × 0.9
  ldy #26
  jsr MulF2
  eor #$FFFF
  sec
  adc ck_pa
  sta ck_pa
  bra @pd
@sw: lda #546
  ldy bq2
  beq :+
  lda #683
: clc
  adc ck_ph
  sta ck_ph
  jsr SinI
  ldy #65                    ; (0.8 rad = 32.6 steps: × 65 / 2)
  ldx bq2
  beq :+
  ldy #77
: jsr Mul8
  cmp #$8000
  ror
  sta ck_pa                  ; (8.8 steps)
@pd: jsr ClockBob
  ; the cart on screen (world lines) and the target height over it: ty = max(24, csy − 124) + sin(t / 46) × 4
  lda c_y
  jsr BAsr6
  sec
  sbc cam_y+2
  sec
  sbc #124
  cmp #24
  bpl :+
  lda #24
: sta bq0
  lda bo_t
  ldy #$00E3
  jsr Ang
  jsr SinA
  ldy #4
  jsr MulF2
  clc
  adc bq0
  asl
  asl
  asl
  asl
  sta bq0                    ; ty (12.4)
  lda bo_st
  bne @fly
  ; entering: eases in (0.04) to 196 (here 160), at its height
  lda #160*16
  sec
  sbc bo_sx
  ldy #10
  jsr MulF2
  clc
  adc bo_sx
  sta bo_sx
  lda bq0
  sta bo_sy
  jsr RingWhere
  lda bo_t
  cmp #91
  bcc :+
  lda #1
  sta bo_st
  stz bo_t
: rts
@fly:
  ; sways about it (sin(t / 80) × 14), easing 0.05 / 0.08
  lda bo_t
  ldy #$0082
  jsr Ang
  jsr SinA
  ldy #14
  jsr MulF2
  clc
  adc #160
  asl
  asl
  asl
  asl
  sec
  sbc bo_sx
  ldy #13
  jsr MulF2
  clc
  adc bo_sx
  sta bo_sx
  lda bq0
  sec
  sbc bo_sy
  ldy #20
  jsr MulF2
  clc
  adc bo_sy
  sta bo_sy
  jsr RingWhere
  lda bo_st
  cmp #2
  bne :+
  jmp @chime
:
  ; ---- swing: light the bob ----
  lda bo_wx
  clc
  adc ck_bx
  sta bqx
  sta t0
  lda bo_wy
  clc
  adc #52
  adc ck_by
  sta bqy
  sta t1
  lda #9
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
  lda frame                  ; ± 6 about the bob
  asl
  asl
  asl
  eor frame
  and #15
  cmp #12
  bcc :+
  sbc #4
: sec
  sbc #6
  clc
  adc bqx
  tax
  ldy bqy
  lda #SC_L
  jsl SparksL
@dark:
  lda bo_hp
  beq :+
  bpl :++
: lda bqx                    ; (bossDie at the bob)
  sta bo_wx
  lda bqy
  sec
  sbc #18
  sta bo_wy
  jmp BossDie
: lda bo_t                   ; (the clock ticks every 60 frames of the swing)
  ldy #60
  ldx #SFX_TICK
  jsl SndIfMod
  ; on the hour (250 frames, 200 when fast) it chimes: 2 cogs, 3 when fast
  ldx #250
  lda bq2
  beq :+
  ldx #200
: txa
  cmp bo_t
  bcs @r
  lda #2
  sta bo_st
  stz bo_t
  stz ck_cogt
  lda bq2                    ; (EASY: 2 always)
  and f:d_hard
  clc
  adc #2
  sta ck_cog
  SFX SFX_HAT
@r: rts
@chime:
  ; the cuckoo bursts out (frames 10 …): "CUCKOO!" at 12, then the cogs one by one, each only when it can be met fairly
  lda bo_t
  cmp #12
  bne :+
  SFX SFX_CAPE
  lda #50
  sta ck_tt
  lda bo_wx
  sec
  sbc #4
  sta ck_tx
  lda bo_wy
  sec
  sbc #20
  asl
  asl
  asl
  asl
  sta ck_ty
: lda bo_t
  cmp #25
  bcc @end
  lda ck_cog
  beq @end
  lda bo_t
  sec
  sbc ck_cogt
  cmp #27
  bcc @end
  jsr CogLaunch
  bcs @end
  SFX SFX_TOSS
  dec ck_cog
  lda bo_t
  sta ck_cogt
@end:
  ; back to the swing after 24 + 26 × 3 + 40 frames, or 30 after the last cog
  lda bo_t
  cmp #24+26*3+40+1
  bcs @back
  lda ck_cog
  bne :+
  lda bo_t
  sec
  sbc ck_cogt
  cmp #31
  bcs @back
: rts
@back:
  lda #1
  sta bo_st
  stz bo_t
  stz ck_cog
  inc bo_cyc
  rts

; ClockBob: ck_bx / ck_by = the bob about the pivot (sin, cos of the pendulum × 50, rounded), ck_sn / ck_cs (× 256)
ClockBob:
  .a16
  .i16
  lda ck_pa
  jsr SinI
  sta ck_sn
  ldy #50
  jsr Mul8
  clc
  adc #128
  jsr BAsr8
  sta ck_bx
  lda ck_pa
  clc
  adc #$4000
  jsr SinI
  sta ck_cs
  ldy #50
  jsr Mul8
  clc
  adc #128
  jsr BAsr8
  sta ck_by
  rts

; SinI: A = an angle (8.8 steps, 256 a turn) → sin × 256, between the table's steps. Keeps Y.
SinI:
  .a16
  .i16
  sta bqi
  phy
  xba
  and #$FF
  asl
  tax
  lda f:TAB_SIN,x
  sta bqj                    ; s0
  txa
  inc a
  inc a
  and #$1FF
  tax
  lda f:TAB_SIN,x
  sec
  sbc bqj
  asl
  pha
  lda bqi
  and #$FF
  lsr a
  tay
  pla
  jsr MulF2                  ; (s1 − s0) × 2 × (f / 2) / 256
  clc
  adc bqj
  ply
  rts

; Mul8: A (signed 16) × Y (signed 8) → A = the product's low 16 bits
Mul8:
  .a16
  .i16
  A8
  sta M7A
  xba
  sta M7A
  tya
  sta M7B
  A16
  lda MPYL
  rts

; CogLaunch (cogLaunch): a cog onto the rail 228 px ahead of the cart's place on the screen (the browser's cam.x + 328),
; rolling back at 0.9 a frame; only where it meets the cart (within 6 px, frames 50-139) on whole rail with no broken
; rail near from 30 frames before to 12 after, no gap on its way, no imp hopping in within 120. Carry clear: thrown.
CogLaunch:
  .a16
  .i16
  jsr CogWhere
  bcc :+
  rts
: pha
  jsr ShotFree
  pla
  bcs CwNo
  sta sh_y,x
  lda #3
  sta sh_k,x
  lda bqb
  sta sh_x,x
  stz sh_xf,x
  stz sh_yf,x
  stz sh_vy,x
  stz sh_vx,x
  stz sh_g,x
  stz sh_cap,x
  stz sh_t,x
  stz sh_c,x
  lda #$8000
  sta sh_lx,x
  clc
  rts
CwNo: sec
  rts
; CogWhere: carry clear, bqb = the cog's x, A = the rail's y there (px), when a cog may be thrown now (also enemy.s:
; the stage's own cogs)
CogWhere:
  .a16
  .i16
  lda cam_x+2
  clc
  adc #292
  sta bqb                    ; sx
  lda #50
  sta bqc                    ; t
  ; (sx − 0.9t − the cart's x falls as t grows: first by 8 frames while 8 on is still short of the cart, then by 1)
@c: lda bqc
  clc
  adc #8
  cmp #140
  bcs @t
  pha
  jsr PathAt
  sta bq9
  ldy #230
  pla
  pha
  jsr MulUB
  eor #$FFFF
  sec
  adc bqb
  sec
  sbc bq9
  bmi :+
  cmp #7
  bcc :+
  pla
  sta bqc
  bra @c
: pla
@t: lda bqc
  jsr PathAt
  sta bq9                    ; the cart's x then
  ldy #230                   ; meet = sx − 0.9 t
  lda bqc
  jsr MulUB
  eor #$FFFF
  sec
  adc bqb
  sta bqa
  sec
  sbc bq9
  bmi :+
  cmp #7
  bcc @try
  bra @n                     ; (not reached it yet)
: cmp #.loword(-6)
  bcs @try
@no: sec                     ; (past the cart: no later t meets it)
  rts
@n: inc bqc
  lda bqc
  cmp #140
  bcc @t
  sec
  rts
@try:
  lda bqc
  jsr Clear
  bcc @n
  lda bqa
  sec
  sbc #20
  sta bqf
  lda bqb
  clc
  adc #10
  sta bqe
  jsr GapsClear
  bcc @n
  ; no imp (bolton) hopping in near it
  ldx #0
@g: lda g_st,x
  beq @gn
  cmp #GST_CAUGHT
  beq @gn
  lda g_k,x
  cmp #GK_IMP
  bne @gn
  lda g_x,x
  sec
  sbc bqa
  bpl :+
  eor #$FFFF
  inc a
: cmp #120
  bcc @n
@gn: inx
  inx
  cpx #MAXG*2
  bne @g
  ; the rail under its start
  lda bqb
  sta bq8
  lda cam_y+2
  sec
  sbc #40
  sta bqd
  jsr RailBelow
  bcs @n
  clc
  rts

; MulUB: A (0-255) × Y (0-255) / 256 → A (the CPU's multiplier)
MulUB:
  .a16
  A8
  sta WRMPYA
  tya
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYL
  xba
  and #$FF
  rts

; CkCapBar: a cog's light (A) as the bar's 0-6 (EASY: × 2, its need is 3)
CkCapBar:
  .a16
  pha
  lda f:d_hard
  bne :+
  pla
  asl
  rts
: pla
  rts

; RingPendAt: carry set on the frame the popcorn starts to wait (t 165; 128 when fast; EASY 120 and only every 2nd
; round of tricks unless fast)
RingPendAt:
  .a16
  ldx #128
  lda bq2
  bne @at
  ldx #165
  lda f:d_hard
  bne @at
  lda bo_cyc
  lsr
  bcc @no
  ldx #120
@at: cpx bo_t
  bne @no
  sec
  rts
@no: clc
  rts

; RingThrow: two balls (three when fast or after the first throw), each timed to come down while the cart is on whole
; rail (ringFlight), the first on its front, the others 48 and 92 px further ahead
RingThrow:
  .a16
  lda f:d_hard               ; (EASY: always 2, fast too — こあ 2026-12-19)
  beq @two
  lda bq2
  bne @three
  lda bo_nth
  beq @two
@three: lda #3
  bra :+
@two: lda #2
: sta bq3                    ; n
  stz bq4                    ; i
@b: lda bq4
  asl
  asl
  asl                        ; 8i
  clc
  adc #70
  sta bq5                    ; the flight wanted
  lda bq4
  asl
  asl
  asl
  sta t0
  asl
  adc t0                     ; 24i
  sta bq6                    ; the wait
  jsr RingFlight
  bne :+
  jmp @n
:
  sta bq7                    ; tt
  ; where the cart is when it comes down, and the rail there
  clc
  adc bq6
  jsr PathAt
  sta bq8
  jsr RailNear
  bcc :+
  jmp @n
:
  sta bq9                    ; ly
  lda bq4
  asl
  tax
  lda f:THROW_DX,x
  clc
  adc bq8
  sta bq8                    ; lx
  jsr ShotFree
  bcc :+
  jmp @n
:
  SFX SFX_TOSS
  lda #1
  sta sh_k,x
  lda bq4
  sta sh_c,x
  lda bq6
  eor #$FFFF
  inc a
  sta sh_t,x
  stz sh_cap,x
  stz sh_xf,x
  stz sh_yf,x
  lda #31                    ; 0.03
  sta sh_g,x
  lda bq8
  sta sh_lx,x
  lda bq9
  sta sh_ly,x
  lda bo_wx
  sec
  sbc #30
  sta sh_x,x
  lda bo_wy
  clc
  adc #30
  sta sh_y,x
  ; vx = (lx − x) × 256 / tt
  lda bq8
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
  ; vy = ((ly − 16 − y) × 1024 − 31 × tt (tt − 1) / 2) / tt  (1/1024 px)
  lda bq9
  sec
  sbc #16
  sec
  sbc sh_y,x
  sta t0
  ; × 1024 as a 24-bit number: bqa = low byte, bqb = the middle and high bytes
  stz bqa
  asl
  asl
  sta bqb                    ; dy × 4 in the upper 16 bits (×1024 = × 4 × 256)
  stz bqc
  lda t0
  bpl :+
  dec bqc
: ; − 31 × m, m = tt (tt − 1) / 2
  phx
  A8
  lda bq7
  sta WRMPYA
  dec a
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  lsr
  sta t0                     ; m
  ; 31 m = 32 m − m, as 24 bits (t1 low word, t2 high byte)
  stz t2
  asl
  rol t2
  asl
  rol t2
  asl
  rol t2
  asl
  rol t2
  asl
  rol t2
  sec
  sbc t0
  sta t1
  lda t2
  sbc #0
  sta t2
  ; bqa..bqc (as bytes: bqa low, bqb mid+high) − t1/t2
  lda bqa
  and #$FF
  sta t0
  lda bqb
  xba
  and #$FF00
  ora t0
  sec
  sbc t1                     ; the low 16 bits
  sta t0
  lda bqb
  xba
  and #$FF
  sta t3
  lda bqc
  xba
  and #$FF00
  ora t3                     ; the high 16 bits (sign in bit 15)
  sbc t2
  sta t3
  ; back into bqa (low byte), bqb (bits 8-23), bqc (sign)
  lda t0
  and #$FF
  sta bqa
  lda t0
  xba
  and #$FF
  sta bqb
  lda t3
  xba
  and #$FF00
  ora bqb
  sta bqb
  stz bqc
  lda t3
  bpl :+
  dec bqc
: jsr DivS
  plx
  sta sh_vy,x
@n: inc bq4
  lda bq4
  cmp bq3
  beq :+
  jmp @b
: rts
THROW_DX: .word 8, 56, 100

; DivS: the signed number bqc:bqb:bqa (bqa a byte, bqb bits 8-23, bqc 0 or $FFFF) / bq7 (1-255) → A (signed 16)
DivS:
  .a16
  lda bqc
  beq @pos
  ; negate (24 bits)
  lda bqa
  and #$FF
  eor #$FF
  inc a
  sta t4                     ; 1-$100
  lda bqb
  eor #$FFFF
  ldy t4
  cpy #$100
  bne :+
  inc a
: sta bqb
  lda t4
  and #$FF
  sta bqa
@pos:
  ; (bqb / tt) × 256 + ((bqb mod tt) × 256 + bqa) / tt
  lda bqb
  ldx bq7
  jsr Div8
  xba
  and #$FF00
  sta t4
  txa
  xba
  and #$FF00
  ora bqa
  ldx bq7
  jsr Div8
  ora t4
  ldx bqc
  beq :+
  eor #$FFFF
  inc a
: rts

; Div8: A / X (X 1-255) → A quotient, X remainder (the CPU's divider)
Div8:
  .a16
  .i16
  sta WRDIVL
  txa
  A8
  sta WRDIVB
  A16
  nop
  nop
  nop
  nop
  nop
  nop
  nop
  nop
  lda RDDIVL
  ldx RDMPYL
  rts

; RingFlight (ringFlight): bq5 = the flight wanted, bq6 = the wait → A = a flight near it (56-118) that lands while the
; cart is on whole rail from 30 frames before to 12 after, with no broken rail near (0 = none)
RingFlight:
  .a16
  stz bqd                    ; d
@d: lda bq5
  clc
  adc bqd
  jsr @try
  bne @r
  lda bq5
  sec
  sbc bqd
  jsr @try
  bne @r
  lda bqd
  clc
  adc #2
  sta bqd
  cmp #50
  bcc @d
  lda #0
@r: rts
@try:
  cmp #56
  bcc @no
  cmp #119
  bcs @no
  pha
  clc
  adc bq6
  jsr Clear
  pla
  bcs :+
@no: lda #0
: rts

; Clear: A = frame T of the path → carry set if the cart is on whole rail with no broken rail within 28 px from T − 30
; to T + 12 (and T is on the path)
Clear:
  .a16
  cmp #201
  bcs @no
  pha
  clc
  adc #12
  cmp #201
  bcc :+
  lda #200
: jsr PathAt
  clc
  adc #28
  sta bqe                    ; to
  pla
  sec
  sbc #30
  bpl :+
  lda #0
: cmp #40                    ; (in the air now: the first 40 frames count as the air)
  bcs :+
  ldx c_rail
  cpx #$FFFF
  beq @no
: jsr PathAt
  sec
  sbc #28
  sta bqf                    ; from
  jmp GapsClear
@no: clc
  rts

; PopClear (popClear): the cart's next 120 frames on whole rail, no broken rail near (frames 10-120)
PopClear:
  .a16
  ldx c_rail
  cpx #$FFFF
  beq @no
  lda #10
  jsr PathAt
  sec
  sbc #28
  sta bqf
  lda #120
  jsr PathAt
  clc
  adc #28
  sta bqe
  jmp GapsClear
@no: clc
  rts

; GapsClear: carry set if no gap [x, x + w] overlaps (bqf, bqe)
GapsClear:
  .a16
  ; the gaps follow the checkpoints and the lamps in cps_p
  lda [cps_p]
  and #$FF
  asl
  asl
  inc a
  tay
  lda [cps_p],y
  and #$FF
  asl
  asl
  sta t0
  tya
  sec                        ; + 1
  adc t0
  tay
  lda [cps_p],y
  and #$FF
  beq @yes
  sta t0
  iny
@g: lda [cps_p],y            ; x0
  cmp bqe
  bpl @n
  iny
  iny
  lda [cps_p],y              ; x1
  dey
  dey
  cmp bqf
  bmi @n
  beq @n
  clc
  rts
@n: iny
  iny
  iny
  iny
  dec t0
  bne @g
@yes: sec
  rts

; The cart's ride if left to itself (cartPath: its speed eases to the cruise, 1/32 a frame, as OnRail with no input),
; made a few frames a frame from a snapshot (PathStart at a wind-up or when the popcorn starts to wait) and asked for
; by PathAt. Once the speed is steady (cruise − v in 0-31: the easing adds nothing more) the rest is a straight line.
PathStart:
  .a16
  .i16
  lda c_x
  and #$FF
  sta f:ps_f
  lda c_x+1
  sta f:ps_w
  lda c_vx
  sta f:ps_v
  lda #0
  sta f:ps_n
  sta f:ps_st
  lda frame
  sta f:ps_snap
  rts

; PathStep: A = frames at most to add to path_x. Keeps X, Y.
PathStep:
  .a16
  .i16
  phx
  phb
  pea $7E7E
  plb
  plb
  sta bqi
  ldx ps_n
  lda ps_st
  bne @d
@k: cpx #PATH_N
  bcs @d
  lda st_cruise
  sec
  sbc ps_v
  cmp #32
  bcc @steady
  pha
  txa
  asl
  tay
  lda ps_w
  sta path_x,y
  lda ps_f
  clc
  adc ps_v
  pha
  xba
  and #$FF
  clc
  adc ps_w
  sta ps_w
  pla
  and #$FF
  sta ps_f
  pla
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  clc
  adc ps_v
  sta ps_v
  inx
  dec bqi
  bne @k
  bra @d
@steady:
  lda #1
  sta ps_st
@d: stx ps_n
  plb
  plx
  rts

; PathAt: A = frames from now (0-200) → A = the cart's x then. Keeps X, Y.
PathAt:
  .a16
  .i16
  phx
  phy
  sta bqj
  lda frame
  sec
  sbc f:ps_snap
  cmp #40
  bcc :+
  jsr PathStart              ; (an old snapshot: from now)
  lda #0
: clc
  adc bqj
  sta bqj                    ; its frame in the path
@more:
  cmp f:ps_n
  bcc @tab
  lda f:ps_st
  bne @lin
  lda f:ps_n
  cmp #PATH_N
  bcs @lin
  lda #32
  jsr PathStep
  lda bqj
  bra @more
@tab:
  asl
  tax
  lda f:path_x,x
  ply
  plx
  rts
@lin:
  ; x = w + (f + m × v) >> 8, m = frames past the table (≤ 255)
  lda bqj
  sec
  sbc f:ps_n
  cmp #256
  bcc :+
  lda #255
: sta bqi
  A8
  sta WRMPYA
  lda f:ps_v
  sta WRMPYB
  A16
  nop
  nop
  lda RDMPYL
  sta bqj                    ; m × v low
  A8
  lda bqi
  sta WRMPYA
  lda f:ps_v+1
  sta WRMPYB
  A16
  nop
  nop
  lda f:ps_f
  clc
  adc bqj
  xba
  and #$FF
  clc
  adc RDMPYL                 ; m × v high
  clc
  adc f:ps_w
  ply
  plx
  rts

; RailNear: bq8 = x → A = the y of the rail there nearest the cart's (whole px), carry clear (set: none)
RailNear:
  .a16
  lda c_y
  jsr BAsr6
  sta bqd                    ; the cart's y
  lda #$7FFF
  sta bqe                    ; the best distance
  ldx #0
  lda n_rails
  sta bqf
@r: lda bq8
  cmp rails,x
  bmi @n
  cmp rails+2,x
  bpl @n
  jsr RailY
  pha
  sec
  sbc bqd
  bpl :+
  eor #$FFFF
  inc a
: cmp bqe
  bcs :+
  sta bqe
  pla
  sta bqg
  bra @n
: pla
@n: txa
  clc
  adc #RAIL_SZ
  tax
  dec bqf
  bne @r
  lda bqe
  cmp #$7FFF
  beq :+
  lda bqg
  clc
  rts
: sec
  rts

; RailBelow (Ph.railBelow): bq8 = x, bqd = y → A = the highest rail there at or below y, carry clear (set: none)
RailBelow:
  .a16
  lda #$7FFF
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
  cmp bqd
  bmi @n
  cmp bqe
  bpl @n
  sta bqe
@n: txa
  clc
  adc #RAIL_SZ
  tax
  dec bqf
  bne @r
  lda bqe
  cmp #$7FFF
  beq :+
  clc
  rts
: sec
  rts

; RailY: X = rail offset, bq8 = x → A = its y (whole px); keeps X and the cart's slope
RailY:
  .a16
  phx
  lda c_s
  pha
  stz t5
  lda bq8
  jsl RailAtL
  jsr BAsr6
  sta bqh
  pla
  sta c_s
  plx
  lda bqh
  rts

; ShotFree: X = a free shot (carry clear), carry set: none
ShotFree:
  .a16
  ldx #0
: lda sh_k,x
  beq :+
  inx
  inx
  cpx #BSHOT*2
  bne :-
  sec
  rts
: clc
  rts

; RingPops: the cape full of popcorn (4, 5 when fast) from his cape, each a beat after the last; a pack of their own
RingPops:
  .a16
  lda #4
  ldx bq2
  beq :+
  pha
  lda f:d_hard
  tax
  pla
  cpx #0
  beq :+
  inc a
: sta bq3                    ; n
  lda pk_id
  inc a
  and #7
  sta pk_id
  asl
  tax
  stz pk_c,x
  stz bq4                    ; i
  ldx #0
@l: lda g_st,x
  beq @f
  inx
  inx
  cpx #MAXG*2
  bne @l
  rts
@f: lda #GST_MOVE
  sta g_st,x
  lda #GK_POP
  sta g_k,x
  stz g_xf,x
  stz g_cap,x
  stz g_lit,x
  stz g_vy,x
  stz g_ct,x
  stz g_ang,x
  lda #1                     ; (the boss's: 1.1 × the speed)
  sta g_fix,x
  lda #$FFFF                 ; (not one of the stage's ghosts)
  sta g_gi,x
  lda pk_id
  sta g_pk,x
  lda bq3
  sta g_pn,x
  lda bq4
  asl
  sta t0
  asl
  adc t0                     ; 6i
  sta t0
  clc
  adc bo_wx
  sec
  sbc #10
  sta g_x,x
  lda t0
  eor #$FFFF
  inc a
  sta g_t,x
  lda bo_wy
  clc
  adc #30
  jsr BAsl6
  sta g_y,x
  lda bo_wy
  clc
  adc #40
  adc t0
  jsr BAsl6
  sta g_by,x
  inc bq4
  lda bq4
  cmp bq3
  beq :+
  jmp @l
:
  rts

; CellDrop: a battery on a little parachute, let down from the top of the screen ahead of the cart
CellDrop:
  .a16
  jsr ShotFree
  bcc :+
  rts
: lda #2
  sta sh_k,x
  stz sh_t,x
  stz sh_yf,x
  lda frame                  ; 194 + 0-59 on screen (the browser's 230 + rng × 60)
  asl
  asl
  asl
  asl
  asl
  eor frame
  and #63
  cmp #60
  bcc :+
  sbc #4
: clc
  adc #194
  asl
  asl
  asl
  asl
  sta sh_c,x                 ; (12.4)
  lda cam_y+2
  sec
  sbc #10
  sta sh_y,x
  lda #$8000
  sta sh_lx,x
: rts

; ---- the shots (stepShots: the balls and the battery) ----
ShotsStep:
  .a16
  .i16
  ldx #0
@s: lda sh_k,x
  bne :+
  jmp @n
: inc sh_t,x
  cmp #4
  bcc :+
  jsr MnShot                 ; (THE MANOR's furniture and orbs)
  jmp @n
: cmp #3
  bne :+
  jmp @cog
: cmp #2
  beq :+
  jmp @ball
:
  ; the battery: drifts left (0.55), sways (2 × sin(t / 12)), comes down (0.8) to 18 above the cart
  lda sh_c,x
  sec
  sbc #9                     ; (12.4)
  sta sh_c,x
  cmp #.loword(-56*16)
  bpl :+
  stz sh_k,x
  jmp @n
: lda sh_t,x
  ldy #$0365
  jsr Ang
  jsr SinA
  ldy #2
  jsr MulF2
  sta t0
  lda sh_c,x
  jsr BAsr4
  clc
  adc cam_x+2
  adc t0
  sta sh_x,x
  lda sh_yf,x
  clc
  adc #819
  sta t0
  and #1023
  sta sh_yf,x
  lda t0
  jsr BAsr10
  clc
  adc sh_y,x
  sta sh_y,x
  lda c_y
  jsr BAsr6
  sta t1                     ; the cart's y
  sec
  sbc #18
  cmp sh_y,x
  bpl :+
  sta sh_y,x
: ; caught by the cart: x within 16, y from 34 above to 4 below
  lda sh_x,x
  sec
  sbc c_x+1
  bpl :+
  eor #$FFFF
  inc a
: cmp #16
  bcs @nc
  lda sh_y,x
  sec
  sbc t1
  cmp #.loword(-34+1)
  bmi @nc
  cmp #4
  bpl @nc
  stz sh_k,x
  SFX SFX_BATTERY
  lda bat
  clc
  adc #35*256
  cmp #100*256
  bcc :+
  lda #100*256
: sta bat
  lda sh_x,x
  sta bqx
  lda sh_y,x
  sta bqy
  phx
  lda bqy
  sec
  sbc #8
  tay
  ldx bqx
  lda #PK_POWER
  jsl PopAddL
  lda #10
  sta t0
  ldx bqx
  ldy bqy
  lda #SC_H
  jsl SparksL
  plx
@nc: jmp @n
@cog:
  ; a cog (KING CUCKOO): lit 6 frames it breaks (+100); rolls back along the rail at 0.9, falls off its end
  lda sh_x,x
  sta t0
  lda sh_y,x
  sec
  sbc #9
  sta t1
  lda #9
  sta t2
  jsl InBeamL
  bcc @cdk
  inc sh_cap,x
  lda sh_cap,x
  cmp f:EZ+EZ_COG            ; (EASY 3)
  bcc @cdk
  stz sh_k,x
  SFX SFX_FIZZ
  phx
  sed
  clc
  lda score
  adc #$0100
  sta score
  lda score+2
  adc #0
  sta score+2
  cld
  jsl LifeCheckL
  plx
  phx
  lda sh_y,x
  sec
  sbc #16
  tay
  lda sh_x,x
  tax
  lda #$0100
  sta t0
  stz t1
  lda #PK_NUM
  jsl PopAddL
  plx
  phx
  lda #8
  sta t0
  lda sh_y,x
  sec
  sbc #7
  tay
  lda sh_x,x
  tax
  lda #SC_M
  jsl SparksL
  plx
  jmp @n
@cdk:
  lda sh_xf,x                ; x − 0.9
  sec
  sbc #230
  sta t0
  and #$FF
  sta sh_xf,x
  lda t0
  jsr BAsr8
  clc
  adc sh_x,x
  sta sh_x,x
  lda sh_c,x                 ; its turn (8 to a quarter turn: rot −= 0.9 / 7)
  clc
  adc #168
  sta sh_c,x
  ; on the rail (within 10 below it) or falling (0.2 a frame²)
  lda sh_x,x
  sta bq8
  lda sh_y,x
  sec
  sbc #12
  sta bqd
  phx
  jsr RailBelow
  plx
  bcs @fall
  sta t0
  sec
  sbc sh_y,x
  cmp #10
  bpl @fall
  lda t0
  sta sh_y,x
  stz sh_yf,x
  stz sh_vy,x
  bra @chit
@fall:
  lda sh_vy,x
  clc
  adc #205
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
@chit:
  ; the cart (hitsCart(x, y − 9, 6))
  lda c_inv
  bne @cout
  lda c_x+1
  sec
  sbc #14+6
  cmp sh_x,x
  bpl @cout
  clc
  adc #30+12
  cmp sh_x,x
  bmi @cout
  beq @cout
  lda c_y
  jsr BAsr6
  sta t0
  lda sh_y,x
  sec
  sbc #9
  sta t1
  lda t0
  sec
  sbc #26+6
  cmp t1
  bpl @cout
  lda t0
  clc
  adc #4
  cmp t1
  bmi @cout
  beq @cout
  lda #1
  sta bo_kill
@cout:
  lda sh_x,x
  sec
  sbc cam_x+2
  cmp #.loword(-30)
  bpl :+
  jmp @gone
: lda cam_y+2
  clc
  adc #212+30
  cmp sh_y,x
  bpl :+
  jmp @gone
: jmp @n
@ball:
  lda sh_t,x
  beq @skip
  bpl @go
@skip: jmp @n
@go:
  ; lit: 8 frames of light and it fizzles (+50)
  lda sh_x,x
  sta t0
  lda sh_y,x
  sta t1
  lda #10
  sta t2
  jsl InBeamL
  bcc @dk
  inc sh_cap,x
  lda sh_cap,x
  cmp f:EZ+EZ_BALL           ; (EASY 3)
  bcc @dk
  stz sh_k,x
  SFX SFX_FIZZ
  phx
  lda #$0050
  sta t0
  stz t1
  sed
  clc
  lda score
  adc #$0050
  sta score
  lda score+2
  adc #0
  sta score+2
  cld
  jsl LifeCheckL
  plx
  phx
  lda sh_y,x
  sec
  sbc #8
  tay
  lda sh_x,x
  tax
  lda #$0050
  sta t0
  stz t1
  lda #PK_NUM
  jsl PopAddL
  plx
  phx
  lda #6
  sta t0
  ldy sh_y,x
  lda sh_x,x
  tax
  lda #SC_M
  jsl SparksL
  plx
  jmp @n
@dk:
  ; a ball reaching the rail unlit bounces back along it in low hops
  lda sh_vy,x
  bmi @mv
  beq @mv
  lda sh_x,x
  sta bq8
  lda sh_y,x
  sec
  sbc #10
  sta bqd
  phx
  jsr RailBelow
  plx
  bcs @mv
  sta t0                     ; rb
  sec
  sbc #4
  cmp sh_y,x
  beq :+
  bpl @mv                    ; y ≥ rb − 4
: lda sh_vy,x
  clc
  adc #512
  jsr BAsr10
  eor #$FFFF
  sec
  adc sh_y,x                 ; y − vy
  sec
  sbc #2
  cmp t0
  beq :+
  bpl @mv                    ; ≤ rb + 2
: lda t0
  sec
  sbc #4
  sta sh_y,x
  stz sh_yf,x
  SFX SFX_BOING
  lda #$8000
  sta sh_lx,x
  lda #.loword(-1741)        ; −1.7
  sta sh_vy,x
  lda #.loword(-179)         ; −0.7
  sta sh_vx,x
  lda #123                   ; 0.12
  sta sh_g,x
@mv:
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
  lda sh_vy,x
  clc
  adc sh_g,x
  sta sh_vy,x
  ; the cart (cartBox, r 3)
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
  adc #1                     ; (y1 + r = cart y − 2 + 3)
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
  bmi @n
@gone: stz sh_k,x
@n: inx
  inx
  cpx #BSHOT*2
  beq :+
  jmp @s
: rts

; ---- small arithmetic ----
BAsr4:
  .a16
  cmp #$8000
  ror
BAsr3: cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  rts
BAsr10:
  .a16
  cmp #$8000
  ror
  cmp #$8000
  ror
BAsr8:
  .a16
  xba
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: rts
BAsr6:
  .a16
  cmp #$8000
  ror
  cmp #$8000
  ror
  bra BAsr4
BAsr5:
  .a16
  cmp #$8000
  ror
  bra BAsr4
BAsl6:
  .a16
  asl
  asl
  asl
  asl
  asl
  asl
  rts

; Ang: A = a count, Y = radians a count (8.8, as 256 steps a turn: 256 / (2π × the period's divisor)) → A = the angle
; in steps (0-255), (A × Y) >> 8: (cl × Ki + ch × Kf + (cl × Kf) >> 8) & 255
Ang:
  .a16
  .i16
  sta bqi
  sty bqj
  A8
  lda bqi
  sta WRMPYA
  lda bqj
  sta WRMPYB                 ; cl × Kf
  nop
  nop
  nop
  nop
  lda RDMPYH
  sta bqk
  lda bqi+1
  sta WRMPYA
  lda bqj
  sta WRMPYB                 ; ch × Kf
  nop
  nop
  nop
  nop
  lda RDMPYL
  clc
  adc bqk
  sta bqk
  lda bqi
  sta WRMPYA
  lda bqj+1
  sta WRMPYB                 ; cl × Ki
  nop
  nop
  nop
  nop
  lda RDMPYL
  clc
  adc bqk
  A16
  and #$FF
  rts

; SinA: A = steps → sin × 256 (signed)
SinA:
  .a16
  and #$FF
  asl
  phx
  tax
  lda f:TAB_SIN,x
  plx
  rts

; ---- the picture (claude/sfc-ghost-spec.md §14) ----
; 16×16 pieces in spare OBJ tiles (slots, a free list). The body is drawn by cells: a fixed list of 16×16 places about
; the boss (tools/pack.js), each holding a slot while it shows a piece; a pose change queues the cells whose piece
; changes, and a cell keeps showing its old piece until the new one is in. Its sprites are a run of the cells' words
; added to the box's origin (no per-sprite checks: the run is cut at the screen's edges by the CUT table). The small
; pictures (hat, balls, marks, "!", the battery's canopy) take slots as they are drawn and give them back when not.

; CacheInit: the slots (the free pieces of the items' row, two double rows from 416; CacheGrow adds more), all free,
; the cells empty
; SpareSlots: A = the first spare tile of a double row's top: the slots up to its end at X (× 2) on
SpareSlots:
  .a16
  bit #15
  beq @x
: sta f:sl_tile,x
  inx
  inx
  inc a
  inc a
  bit #15
  bne :-
@x: rts

CacheInit:
  .a16
  .i16
  lda #0
  sta f:ou_pp
  lda #40
  sta f:bo_bwait
  stz bo_gp
  stz bo_gr
  stz bo_gc
  lda #$FFFF
  sta bo_pk
  ldx #0
  lda #0
: sta f:bo_giv,x
  inx
  inx
  cpx #48
  bne :-
  stz bo_nq
  stz bo_nmiss
  stz bo_nsm
  lda #$FFFF
  sta bo_pose
  sta bo_barw
  sta bo_barh
  ldx #0
  lda #390
: sta f:sl_tile,x
  inx
  inx
  clc
  adc #2
  cmp #400
  bcc :-
  lda #416
: sta f:sl_tile,x
  inx
  inx
  clc
  adc #2
  cmp #432
  bcc :-
  lda #448
: sta f:sl_tile,x
  inx
  inx
  clc
  adc #2
  cmp #464
  bcc :-
  ; (and the pieces Stella's, the cart's and the arm's double rows never use: their frames are at most *_MAXP pieces)
  lda #OT_STELLA+STELLA_MAXP*2
  jsr SpareSlots
  lda #OT_CART+CART_MAXP*2
  jsr SpareSlots
  lda #OT_ARM+ARM_MAXP*2
  jsr SpareSlots
  stx bo_ns
  ; all free: the stack holds slot × 2
  ldx #0
: txa
  sta f:sl_free,x
  inx
  inx
  cpx bo_ns
  bne :-
  stx bo_nfree
  ldx #0                     ; (pc_slot, pc_attr: 2 KB of 0, 16 words a turn — a third of a frame a word at a time)
: lda #0
  sta f:pc_slot+0,x
  sta f:pc_slot+2,x
  sta f:pc_slot+4,x
  sta f:pc_slot+6,x
  sta f:pc_slot+8,x
  sta f:pc_slot+10,x
  sta f:pc_slot+12,x
  sta f:pc_slot+14,x
  sta f:pc_slot+16,x
  sta f:pc_slot+18,x
  sta f:pc_slot+20,x
  sta f:pc_slot+22,x
  sta f:pc_slot+24,x
  sta f:pc_slot+26,x
  sta f:pc_slot+28,x
  sta f:pc_slot+30,x
  txa
  clc
  adc #32
  tax
  cpx #512*2*2
  bne :-
  ; the cells: their places (dx, dy from the box) into RAM, nothing shown
  lda bo_cd
  sta p2
  lda bo_cd+2
  sta p2+2
  lda [p2]
  asl
  sta bo_nc                  ; cells × 2
  ldy #2
  lda [p2],y
  sta bo_bx
  ldy #4
  lda [p2],y
  sta bo_by
  ldy #6
  ldx #0
: lda [p2],y
  sta f:bc_pos,x
  lda #0
  sta f:bc_tile,x
  sta f:bc_q,x
  lda #$FFFF
  sta f:bc_slot,x
  sta f:bc_have,x
  sta f:bc_want,x
  sta f:bc_vi,x
  iny
  iny
  inx
  inx
  cpx bo_nc
  bne :-
  lda f:bc_pos-2,x
  and #$FF
  clc
  adc #16
  sta f:bo_bw
  lda #1
  sta f:bo_vd
  sty bo_cut                 ; the CUT table's offset in the record
  tya
  clc
  adc #256
  sta bo_pt                  ; the pose table's
  rts

; BossOuch (ouch.s, a miss's close-up beginning while a boss is on): the picture takes Stella's, the cart's and the
; arm's tiles (0-95), whose spare pieces the boss had (CacheInit): they are taken back — off the free list, the small
; pieces in them out of VRAM, the body's cells in them emptied and queued again (they come back in other slots when
; there are any). The stage's load after the miss makes the cache anew.
OU_TILES = 96
; BossOuchP (ouch.s, the miss's first frames before the close-up): the body's cells in those tiles move out early —
; each takes a slot past OU_TILES and is queued, still showing its old piece until the new copy is in (else they were
; empty for some frames when the close-up came: MR. MIDNIGHT's face missing, こあ 2026-12-18)
BossOuchP:
  AI16
  lda f:ou_pp
  bne @mv
  lda #1                     ; (once a miss: the slots nothing draws in it — the pool's frames of the kinds with no
  sta f:ou_pp                ; ghost about (none come in a miss) and the capture rings' (no light in a miss); the
  sta f:ou_only              ; stage's load after the miss makes the cache, the pool and the rings anew)
  jsr PoolGo
  lda #0
  sta f:ou_only
  lda bo_gr
  bne @mv
  lda #1
  sta bo_gr
  lda #RS_TILE
: ldx bo_ns
  cpx #BSLOTS*2
  bcs @mv
  sta f:sl_tile,x
  pha
  txa
  jsr SlotPush
  inx
  inx
  stx bo_ns
  pla
  clc
  adc #2
  cmp #RS_TILE+16
  bcc :-
@mv: jsr OuFree
  ldx #0
@c: cpx bo_nc
  bcs @d
  lda f:bc_slot,x
  cmp #$FFFF
  beq @n
  phx
  tax
  lda f:sl_tile,x
  plx
  cmp #OU_TILES
  bcs @n
  lda f:bc_want,x
  cmp #$FFFF
  beq @n
  phx
  jsr SlotPop
  txa
  plx
  bcs @d                     ; (no slot now: next frame)
  sta f:bc_slot,x
  lda #$FFFF
  sta f:bc_have,x
  lda f:bc_q,x
  bne @n
  lda #1
  sta f:bc_q,x
  txa
  ldy bo_nq
  phx
  tyx
  sta f:bo_q,x
  plx
  iny
  iny
  sty bo_nq
@n: inx
  inx
  bra @c
@d: rtl

BossOuchL:
  AI16
  jsr OuFree
  jmp OuSmall
; the free list: only the slots past OU_TILES
OuFree:
  .a16
  .i16
  ldy #0
  ldx #0
@f: cpx bo_nfree
  bcs @fd
  lda f:sl_free,x
  phx
  tax
  lda f:sl_tile,x
  cmp #OU_TILES
  txa
  plx
  bcc :+
  phx
  tyx
  sta f:sl_free,x
  plx
  iny
  iny
: inx
  inx
  bra @f
@fd: sty bo_nfree
  rts
OuSmall:
  .a16
  .i16
  ; the small pieces
  ldx #0
@s: cpx bo_nsm
  bcs @sd
  lda f:sm_list,x
  asl
  phx
  tax
  lda f:pc_slot,x
  dec a
  dec a
  phx
  tax
  lda f:sl_tile,x
  plx
  cmp #OU_TILES
  bcs @sk
  lda #0
  sta f:pc_slot,x
  sta f:pc_attr,x
  plx
  phx                        ; (off the list: the last one in its place)
  ldy bo_nsm
  dey
  dey
  sty bo_nsm
  tyx
  lda f:sm_list,x
  plx
  sta f:sm_list,x
  bra @s
@sk: plx
  inx
  inx
  bra @s
@sd: ; the body's cells
  ldx #0
@c: cpx bo_nc
  bcs @cd
  lda f:bc_slot,x
  cmp #$FFFF
  beq @cn
  phx
  tax
  lda f:sl_tile,x
  plx
  cmp #OU_TILES
  bcs @cn
  lda #$FFFF
  sta f:bc_slot,x
  sta f:bc_have,x
  lda #0
  sta f:bc_tile,x
  lda #1
  sta f:bo_vd
  lda f:bc_q,x
  bne @cn
  lda f:bc_want,x
  cmp #$FFFF
  beq @cn
  lda #1
  sta f:bc_q,x
  txa
  ldy bo_nq
  phx
  tyx
  sta f:bo_q,x
  plx
  iny
  iny
  sty bo_nq
@cn: inx
  inx
  bra @c
@cd: rtl

; SlotPop: X = a free slot × 2 (carry clear), carry set: none
SlotPop:
  .a16
  lda bo_nfree
  beq @no
  dec a
  dec a
  sta bo_nfree
  tax
  lda f:sl_free,x
  tax
  clc
  rts
@no: sec
  rts
; SlotPush: A = slot × 2 back on the free list
SlotPush:
  .a16
  phx
  ldx bo_nfree
  sta f:sl_free,x
  inx
  inx
  stx bo_nfree
  plx
  rts

; BodyPose: A = the body's pose. Each cell whose piece changes: an empty one gives its slot back, the others get a
; slot and are queued for loading (BossUpload).
BodyPose:
  .a16
  .i16
  cmp bo_pose
  bne :+
  rts
: sta bo_pose
  ; its row of words: bo_pt + pose × cells × 2
  sta t0
  lda bo_nc
  sta t1
  lda #0
  ldx t0
  beq :++
: clc
  adc t1
  dex
  bne :-
: clc
  adc bo_pt
  tay
  lda bo_cd
  sta p2
  lda bo_cd+2
  sta p2+2
  ldx #0
@c: lda [p2],y
  cmp f:bc_want,x
  beq @n
  sta f:bc_want,x
  cmp #$FFFF
  bne @show
  ; empty now: its slot back, not drawn
  lda #0
  sta f:bc_tile,x
  inc a
  sta f:bo_vd
  lda #$FFFF
  sta f:bc_have,x
  lda f:bc_slot,x
  cmp #$FFFF
  beq @n
  jsr SlotPush
  lda #$FFFF
  sta f:bc_slot,x
  bra @n
@show:
  cmp f:bc_have,x
  beq @n
  lda f:bc_q,x
  bne @n                     ; (queued already: loads what it wants then)
  inc a
  sta f:bc_q,x
  phx
  lda bo_nq
  tax
  pla
  sta f:bo_q,x
  inx
  inx
  stx bo_nq
  tax
@n: iny
  iny
  inx
  inx
  cpx bo_nc
  bne @c
  rts

; BossUpload (the main loop, before the layers stream: they take what is left of the NMI's time): the text tiles once,
; then up to BLOAD pieces: the queued cells first (in order), then the small pictures the last frame missed
BossUpload:
  AI16
  lda bo_k
  beq @r
  lda bo_on
  beq @r
  lda card_on
  ora card_rst
  beq :+
@r: rtl
: jsr CacheGrow
  jsr SmallFree
  lda #$80
  sta t6
  lda bo_txt
  bne :+
  lda #1
  sta bo_txt
  lda bo_tx+2
  sta t7
  lda bo_ntx
  asl
  asl
  asl
  asl
  asl
  tay
  ldx bo_tx
  lda #VR_OBJ+OT_BTX*16
  jsl VqPush
: jsr VLine                  ; loads left: BLOAD, or one when this frame's work so far ran long (the rest next frame)
  ldx #BLOAD
  cmp #BL_LATE
  bcc :+
  cmp #225                   ; (225-261: still the last frame's blank, early)
  bcs :+
  ldx #1
  lda bo_nq                  ; (the body's cells waiting: all BLOAD, late or not. One a frame let a new pose come in
  ora bo_nmiss               ; half missing for a quarter of a second, こあ 2026-12-17)
  beq :+
  ldx #BLOAD
: stx bq0
  ; the cells, in the order they were queued
  ldx #0
@q: cpx bo_nq
  bcc :+
  jmp @qd
: lda bq0
  bne @qg
  cpx #BL_MORE*2             ; (a boss coming in, ~47 cells at once, hidden till all are in (bo_bwait): more a frame
  bcs @qe                    ; while the NMI's budget lasts)
  lda f:bo_bwait
  beq @qe
  lda vq_bytes
  cmp #BL_BUD
  bcc @qm
@qe: jmp @qd
@qm: inc bq0
@qg: phx
  lda f:bo_q,x
  tax                        ; the cell × 2
  lda f:bc_want,x
  cmp #$FFFF
  beq @qn                    ; (emptied meanwhile)
  lda f:bc_slot,x
  cmp #$FFFF
  bne :+
  phx
  jsr SlotPop
  txa
  plx
  bcs @qk                    ; no slot now: stays queued
  sta f:bc_slot,x
: sta bq3                    ; its slot × 2
  lda f:bc_want,x
  sta f:bc_have,x
  pha
  and #$7FFF
  jsr PieceUp
  pla
  ldy #A_B5
  asl
  bcc :+
  ldy #A_B4
: tya
  ora bq4                    ; the tile
  sta f:bc_tile,x
  tay
  lda f:bc_vi,x              ; (in the list already: its tile there, else the list built again)
  bmi @vd
  phx
  tax
  tya
  sta f:bo_vtile,x
  plx
  bra @vk
@vd: lda #1
  sta f:bo_vd
@vk: dec bq0
@qn: lda #0
  sta f:bc_q,x
  plx
  inx
  inx
  jmp @q
@qk: plx                     ; (kept: the rest move down below)
@qd:
  ; what is left of the queue, to its front
  stx bq1
  ldy #0
: cpx bo_nq
  bcs :+
  lda f:bo_q,x
  phx
  tyx
  sta f:bo_q,x
  plx
  inx
  inx
  iny
  iny
  bra :-
: sty bo_nq
  ; the small pictures wanted
  ldx #0
@m: cpx bo_nmiss
  bcs @md
  lda bq0
  beq @md
  phx
  lda bo_miss,x
  sta bq6                    ; (bit 15: palette B)
  and #$7FFF
  sta bq2
  asl
  tax
  lda f:pc_slot,x
  bne @mn                    ; (in meanwhile)
  jsr SlotPop
  bcs @mf
  stx bq3
  lda bq2
  asl
  tax
  lda bq3
  inc a
  inc a
  sta f:pc_slot,x
  lda frame
  sta f:pc_used,x
  phx
  ldx bq3
  lda f:sl_tile,x
  plx
  ldy #A_B4
  asl bq6
  bcc :+
  ldy #A_B5
: sty bq5
  ora bq5
  sta f:pc_attr,x
  ldx bq3
  lda bq2
  sta f:sl_piece,x
  ; on the list of small pieces in VRAM
  ldx bo_nsm
  sta f:sm_list,x
  inx
  inx
  stx bo_nsm
  lda bq2
  jsr PieceUp
  dec bq0
@mn: plx
  inx
  inx
  bra @m
@mf: plx
@md: stz bo_nmiss
  rtl

; PieceUp: A = piece, bq3 = slot × 2 → its 128 bytes queued into the slot's tiles (top two, bottom two); bq4 = the
; slot's tile. Keeps X.
PieceUp:
  .a16
  phx
  xba
  lsr                        ; × 128
  clc
  adc bo_pc
  sta bq5
  ldx bq3
  lda f:sl_tile,x
  sta bq4
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  sta bq6
  lda bo_pc+2
  sta t7
  lda bq6
  ldx bq5
  ldy #64
  jsl VqPush
  lda bq5
  clc
  adc #64
  tax
  lda bq6
  clc
  adc #256
  ldy #64
  jsl VqPush
  lda vq_bytes               ; (the two DMA set-ups cost the NMI as much as ~160 bytes more)
  clc
  adc #160
  sta vq_bytes
  plx
  rts

; VLine: A = the line the beam is on now (0-261)
VLine:
  .a16
  A8
  lda f:$002137
  lda f:$00213F              ; (the low/high toggle back to low)
  lda f:$00213D
  xba
  lda f:$00213D
  and #1
  xba
  A16
  rts

; SmallFree: the small pieces not drawn in the last two frames give their slots back
SmallFree:
  .a16
  lda bo_nfree               ; (only when the pieces wanted outnumber the free slots: a piece stays while there is room)
  cmp bo_nmiss
  bcc :+
  rts
:
  ldx #0
@l: cpx bo_nsm
  bcs @d
  lda f:sm_list,x
  asl
  tay                        ; (piece × 2)
  phx
  tyx
  lda frame
  sec
  sbc f:pc_used,x
  bmi @keep                  ; (kept ahead: BossTouch)
  cmp #2
  bcc @keep
  lda f:pc_slot,x
  dec a
  dec a
  jsr SlotPush
  lda #0
  sta f:pc_slot,x
  sta f:pc_attr,x
  ; off the list: the last one in its place
  plx
  phx
  ldy bo_nsm
  dey
  dey
  sty bo_nsm
  tyx
  lda f:sm_list,x
  plx
  sta f:sm_list,x
  lda bo_nfree               ; (enough for the missing: the rest stay in, for later)
  cmp bo_nmiss
  bcs @d
  bra @l
@keep: plx
  inx
  inx
  bra @l
@d: rts

; CacheGrow: more slots once they are free: the ghost pool past the boss's own kinds once the stage's ghosts are gone,
; the checkpoint's pieces once the last checkpoint is off screen (the loop never comes back to it)
CacheGrow:
  .a16
  .i16
  ; (every boss: PoolSlots, slot by slot as each kind is no longer wanted. MR. MIDNIGHT waited for every ghost of the
  ; stage to be gone, and until then the body's new cells found no slot: half of him missing, こあ 2026-12-17)
  jsr PoolSlots
  jmp @r
  lda bo_gp
  bne @cp
  ldx #0
: lda g_st,x
  beq :+
  lda g_k,x
  cmp #GK_POP
  bne @cp
: inx
  inx
  cpx #MAXG*2
  bne :--
  lda #1
  sta bo_gp
  lda s_keep
@p: cmp #40
  bcs @cp
  ldx bo_ns
  cpx #BSLOTS*2
  bcs @cp
  pha
  and #7
  asl
  sta t0
  lda 1,s
  and #$FFF8
  asl
  asl
  clc
  adc t0
  adc #OT_POOL
  sta f:sl_tile,x
  txa
  jsr SlotPush
  inx
  inx
  stx bo_ns
  pla
  inc a
  bra @p
@cp:
  lda bo_gc
  bne @r
  jsr CpPast
  bcc @r
  lda #1
  sta bo_gc
  lda #OT_CP
: ldx bo_ns
  cpx #BSLOTS*2
  bcs @r
  sta f:sl_tile,x
  pha
  txa
  jsr SlotPush
  inx
  inx
  stx bo_ns
  pla
  clc
  adc #2
  cmp #OT_CP+16
  bcc :-
@r:
  ; the capture rings' double row (RS_TILE) once no ghost at all is about and the boss makes none (not MR. MIDNIGHT's
  ; popcorn)
  lda bo_gr
  bne @r2
  lda bo_k
  cmp #1
  beq @r2
  ldx #0
: lda g_st,x
  bne @r2
  inx
  inx
  cpx #MAXG*2
  bne :-
  lda #1
  sta bo_gr
  lda #RS_TILE
: ldx bo_ns
  cpx #BSLOTS*2
  bcs @r2
  sta f:sl_tile,x
  pha
  txa
  jsr SlotPush
  inx
  inx
  stx bo_ns
  pla
  clc
  adc #2
  cmp #RS_TILE+16
  bcc :-
@r2: rts

; CpPast: C = the stage's last checkpoint is 40 px off screen to the left (the loop never comes back to it)
CpPast:
  .a16
  lda [cps_p]
  and #$FF
  beq @n
  dec a
  asl
  asl
  inc a
  tay
  lda [cps_p],y
  sec
  sbc cam_x+2
  cmp #.loword(-40)
  bpl @n
  sec
  rts
@n: clc
  rts

; PoolSlots (a boss without popcorn of its own): each 16×16 slot of the ghost pool (and of the checkpoint after it)
; whose owner is no longer wanted: a kind's frames (ghost.s KindsLoad) once none of the kind is about and no wave
; still to come has it, a radius's full ring quadrants (RingLoad) once no such kind is wanted, the pool's unused end,
; and the checkpoint's own pieces once it is behind for good. (The owner of a slot: the last frame or ring that
; starts at or before it, in the order they were put; the pool may run on into the checkpoint's slots.)
POOL_SL = 48                 ; 40 in the pool, 8 in the checkpoint's double row
PoolSlots:
  .a16
  .i16
  lda bo_gc
  bne :+
  jsr CpPast
  bcc :+
  lda #1
  sta bo_gc
  bra @go                    ; (now)
: lda frame                  ; (every 8 frames)
  and #7
  beq @go
  rts
@go:
PoolGo:
  stz t0
  ldx #0
@g: lda g_st,x
  beq :+
  lda g_k,x
  jsr Bit1
  tsb t0
: inx
  inx
  cpx #MAXG*2
  bne @g
  lda f:ou_only              ; (a miss's close-up: only the ghosts still about; no waves, no rings)
  bne @wo
  lda wi
@w: cmp [waves_p]
  bcs @wd
  pha
  asl
  sta t1
  asl
  asl
  adc t1
  clc
  adc #4                     ; (2 + 10 i + 2: its kind)
  tay
  lda [waves_p],y
  and #$FF
  jsr Bit1
  tsb t0
  pla
  inc a
  bra @w
@wd:
  lda bo_k                   ; (MR. MIDNIGHT's popcorn: always wanted)
  cmp #1
  bne :+
  lda #GK_POP
  jsr Bit1
  tsb t0
:
  ; the radii of the kinds wanted
  stz t4
  ldx #0
  lda f:ou_only
  beq @rk
@wo: ldx #3*2                ; (the hazards' kinds stay: they are drawn in a miss)
: lda f:gx_base,x
  beq :+
  txa
  lsr
  jsr Bit1
  tsb t0
: inx
  inx
  cpx #12*2
  bne :--
  stz t4
  bra @new
@rk: txa
  lsr
  jsr Bit1
  bit t0
  beq :+
  lda K_RING,x
  jsr Bit1
  tsb t4
: inx
  inx
  cpx #18
  bne @rk
  ; (nothing new since the last pass: done)
  lda t0
  cmp bo_pk
  bne :+
  lda t4
  cmp bo_pr
  bne :+
  lda bo_gc
  cmp #1
  beq :+
  rts
@new:
: lda t0
  sta bo_pk
  lda t4
  sta bo_pr
  ; the owners' first slots
  ldx #0
  lda #0
: sta f:bo_own,x
  inx
  inx
  cpx #POOL_SL
  bne :-
  ldx #0                     ; (kind × 6 + frame) × 2
  lda #1
  sta t5                     ; owner: kind + 1
@fk: ldy #6
@fo: lda g_tile,x
  beq :+
  jsr @set
: inx
  inx
  dey
  bne @fo
  inc t5
  cpx #9*6*2
  bcc @fk
  ldx #0
  lda #16
  sta t5                     ; owner: 16 + radius
: lda ring_full,x
  beq :+
  jsr @set
: inc t5
  inx
  inx
  cpx #8
  bne :--
  ldx #3*2                   ; (enemy.s: the kinds' extras, owner kind + 1)
  lda #4
  sta t5
: lda f:gx_base,x
  beq :+
  jsr @set
: inc t5
  inx
  inx
  cpx #12*2
  bne :--
  ; each slot: its owner wanted?
  stz t5                     ; owner so far
  ldx #0                     ; slot
@s: txa
  cmp s_next
  bcc :+
  stz t5                     ; (past the pool's end: no frame or ring)
: A8
  lda f:bo_own,x
  A16
  and #$FF
  beq :+
  sta t5
: lda f:bo_giv,x
  and #$FF
  bne @sn                    ; (given)
  lda t5
  bne :+
  cpx #40                    ; nobody's: the pool's end, or the checkpoint's own pieces once it is behind
  bcc @give
  lda bo_gc
  bne @give
  bra @sn
: cmp #16
  bcs :+
  dec a                      ; a kind's frames
  jsr Bit1
  bit t0
  bne @sn
  bra @give
: sec                        ; a radius's ring
  sbc #16
  jsr Bit1
  bit t4
  bne @sn
@give:
  ldy bo_ns
  cpy #BSLOTS*2
  bcs @sn
  A8
  lda #1
  sta f:bo_giv,x
  A16
  txa                        ; the slot's tile: 128 + (s >> 3) × 32 + (s & 7) × 2
  and #7
  asl
  sta t3
  txa
  and #$FFF8
  asl
  asl
  clc
  adc t3
  adc #OT_POOL
  phx
  tyx
  sta f:sl_tile,x
  txa
  jsr SlotPush
  inx
  inx
  stx bo_ns
  plx
@sn: inx
  cpx #POOL_SL
  bcs :+
  jmp @s
: lda bo_gc
  cmp #1
  bne :+
  inc bo_gc                  ; (2: done)
: rts
@set: ; A = a tile of the pool → bo_own[its slot] = t5
  phx
  sec
  sbc #OT_POOL
  pha
  and #31
  lsr
  sta t3
  pla
  lsr
  lsr
  lsr
  lsr
  lsr
  asl
  asl
  asl
  clc
  adc t3
  cmp #POOL_SL
  bcs :+
  tax
  A8
  lda t5
  sta f:bo_own,x
  A16
: plx
  rts

; Bit1: A (0-15) → 1 << A. Keeps X, Y.
Bit1:
  .a16
  phx
  tax
  lda #1
  cpx #0
  beq :++
: asl
  dex
  bne :-
: plx
  rts

; BossDraw (after the world's sprites: behind them all): its shots, the bar, the boss
BossDraw:
  AI16
  jsl DkWin                  ; (a dark stage: window 2 over the far ghosts, beam.s; after GhostDraw)
  lda bo_k
  bne :+
@r: rtl
: lda bo_on
  beq @r
  lda card_on
  beq :+
  stz bo_pal                 ; (a card borrows the palette)
  stz ck_fl
  rtl
: lda bo_pal
  bne @go
  ; its palette into OBJ 5 once no sheet or imp (who use it) is about
  ldx #0
: lda g_st,x
  beq @pg
  lda g_k,x
  cmp #GK_IMP
  beq @r
  cmp #GK_SHEET
  bne @pg
  ldy bo_k                   ; (THE MANOR lets sheets out itself: its palette has their red where theirs is)
  cpy #4
  bne @r
@pg: inx
  inx
  cpx #MAXG*2
  bne :-
  lda #1
  sta bo_pal
  lda bo_pl+2
  sta t7
  ldx bo_pl
  ldy #32
  lda #208
  jsl CgPush
@go:
.ifdef OAMDBG
  lda oam_n
  sta f:$7FE802
.endif
  lda #128
  sta f:bo_lim
  lda #129
  sta f:bo_lim1
  lda bo_pp
  sta p1
  lda bo_pp+2
  sta p1+2
  jsr ShotsDraw
  lda bo_on
  cmp #B_FIGHT
  bne @dead
  lda bo_wait
  bne @r2
  jsr BarDraw
  bra @body
@dead:
  lda bo_t2
  cmp #91
  bcs @r2
  ; fading out: the palette dimmed every 4 frames, and the last 30 frames every other frame
  and #3
  bne :+
  jsr PalFade
: lda bo_t2
  cmp #60
  bcc @body
  lda frame
  and #1
  bne @r2
@body:
  lda bo_sx
  jsr BAsr4
  sta bo_ox
  lda bo_sy
  jsr BAsr4
  clc
  adc #OBJ_TOP
  sta bo_oy
  lda oam_n
  pha
  lda bo_k
  cmp #1
  bne :+
  jsr MidDraw
  bra @hb
: cmp #2
  bne :+
  jsr ClockDraw
  bra @hb
: cmp #3
  bne :+
  jsr StormDraw
  bra @hb
: cmp #4
  bne @hb
  jsr ManorDraw
@hb: plx
  jsr HiBig
.ifdef OAMDBG
  lda oam_n
  sta f:$7FE800
.endif
@r2: rtl

; BodyDraw: the body's cells at bo_ox / bo_oy (behind what was drawn already)
BodyDraw:
  .a16
  .i16
  lda f:bo_bwait             ; (coming in: not before every cell of the first pose is loaded, ~8 frames, at most 40.
  beq @bw                    ; Drawn as they came, his right half was seen missing, こあ 2026-12-17)
  lda bo_nq
  beq @b0
  lda f:bo_bwait
  dec a
  sta f:bo_bwait
  beq @bw
  rts
@b0: lda #0
  sta f:bo_bwait
@bw:
  lda f:bo_vd
  beq :+
  jsr VisBuild
:
  ; the box's left on screen and the run of cells inside the screen (CUT: the cells with dx < v)
  lda bo_ox
  clc
  adc bo_bx
  sta t0                     ; x0
  bpl :+
  jmp @part
: ; its left on screen (mostly): the list of the cells that show something, less those past the right edge (the list
  ; goes by dx: from its end)
  lda #256
  sec
  sbc t0
  sta t1                     ; the cells with dx < t1
  lda f:bo_vn
  tax
  beq :++
: lda f:bo_vpos-2,x
  and #$FF
  cmp t1
  bcc :+
  dex
  dex
  bne :-
: stx t5
  lda bo_oy
  clc
  adc bo_by
  xba
  and #$FF00
  clc
  adc t0
  sta t3
  lda oam_n
  sta t4
  asl
  asl
  tay
  lda #128
  sec
  sbc oam_n
  asl
  cmp t5
  bcc :+
  lda t5
: sta t2                     ; (as many as OAM still takes)
  tax                        ; (sta sets no flags: an OAM already full here ran the loop on for ever)
  beq @fd
  ldx #0
  phb
  pea $7E7E
  plb
  plb
  lda bo_fo
  bne @ff
@f: lda bo_vpos,x            ; (the plain run: the flash's palette needs the other)
  clc
  adc t3
  sta oam,y
  lda bo_vtile,x
  sta oam+2,y
  iny
  iny
  iny
  iny
  inx
  inx
  cpx t2
  bne @f
  plb
  bra @fd
@ff: lda bo_vpos,x
  clc
  adc t3
  sta oam,y
  lda bo_vtile,x
  ora bo_fo
  sta oam+2,y
  iny
  iny
  iny
  iny
  inx
  inx
  cpx t2
  bne @ff
  plb
@fd: tya
  lsr
  lsr
  sta oam_n
  rts
@part:
  lda bo_cd
  sta p2
  lda bo_cd+2
  sta p2+2
  stz t1                     ; the first cell
  lda t0
  bpl @l
  eor #$FFFF
  inc a
  cmp #256
  bcc :+
  rts
: clc
  adc bo_cut
  tay
  lda [p2],y
  and #$FF
  asl
  sta t1
@l: lda #256
  sec
  sbc t0
  bmi :+
  bne :++
: jmp @none
:
  cmp #256
  bcc :+
  lda bo_nc
  bra :++
: clc
  adc bo_cut
  tay
  lda [p2],y
  and #$FF
  asl
: sta t2                     ; the cells before t2
  ; the origin: (y0 << 8) + x0 as one number (each cell's x stays in 0-255: no carry into y)
  lda bo_oy
  clc
  adc bo_by
  xba
  and #$FF00
  clc
  adc t0
  sta t3
  lda oam_n
  sta t4                     ; the first sprite
  asl
  asl
  tay
  ldx t1
  phb
  pea $7E7E
  plb
  plb
@c: cpx t2
  bcs @e
  cpy #512                   ; (128 sprites at most)
  bcs @e
  lda bc_tile,x               ; (bank $7E: the cells and the OAM copy)
  beq @n
  ora bo_fo
  sta oam+2,y
  lda bc_pos,x
  clc
  adc t3
  sta oam,y
  iny
  iny
  iny
  iny
@n: inx
  inx
  bra @c
@e: plb
  tya
  lsr
  lsr
  cmp #129
  bcc :+
  lda #128
: sta oam_n
@none: rts

; ShPose: BossPose for a shot (ShotsDraw, MnShotDraw) with its own size bits: the shots come before the boss's own
; sprites (HiBig over those only) and among the items' frames (DrawFrame: 8×8 too). Without them a shot's 16×16
; pieces showed as their top-left 8×8: MR. MIDNIGHT's targets and the battery's canopy cut away, こあ 2026-12-17
ShPose:
  .a16
  ldx oam_n
  phx
  jsr BossPose
  plx
  jmp HiBig

; ShPoseOr: ShPose A; if nothing of it was drawn (its pieces not in VRAM yet), ShPose Y instead (こあ 2026-12-19
; 「弾が消えることがある」)
ShPoseOr:
  .a16
  .i16
  phy
  ldx oam_n
  phx
  jsr ShPose
  plx
  ply
  cpx oam_n
  bne :+
  tya
  jmp ShPose
: rts

; HiBig: the size bits (16×16) of sprites X … oam_n − 1 (the x bits stay): a byte holds four sprites' bits
HiBig:
  .a16
  .i16
  cpx oam_n
  bcs @r
  txa
  lsr
  lsr
  tay                        ; the first byte
  txa
  and #3
  tax
  lda f:HI_FROM,x
  and #$FF
  sta bqi                    ; its mask
  lda oam_n
  dec a
  pha
  and #3
  tax
  lda f:HI_TO,x
  and #$FF
  sta bqj                    ; the last byte's mask
  pla
  lsr
  lsr
  sta bqk                    ; the last byte
  cpy bqk
  bne :+
  lda bqi                    ; (one byte: both)
  and bqj
  bra @last
: A8
  lda bqi
  ora oam+512,y
  sta oam+512,y
@mid: iny
  cpy bqk
  beq :+
  lda #$AA
  ora oam+512,y
  sta oam+512,y
  bra @mid
: A16
  lda bqj
@last: A8
  ora oam+512,y
  sta oam+512,y
  A16
@r: rts
HI_FROM: .byte $AA, $A8, $A0, $80
HI_TO: .byte $02, $0A, $2A, $AA

; VisBuild: the cells that show something, in order (BodyDraw's list)
VisBuild:
  .a16
  .i16
  phb
  pea $7E7E
  plb
  plb
  stz bo_vd
  ldx #0
  ldy #0
@l: lda bc_tile,x
  beq @n
  sta bo_vtile,y
  lda bc_pos,x
  sta bo_vpos,y
  tya
  sta bc_vi,x
  iny
  iny
  bra :+
@n: lda #$FFFF
  sta bc_vi,x
: inx
  inx
  cpx bo_nc
  bne @l
  sty bo_vn
  plb
  rts

; PalFade: the palette × (90 − t2) / 90 into bo_pbuf, sent
PalFade:
  .a16
  lda #90
  sec
  sbc bo_t2
  asl
  asl
  asl
  asl
  asl
  ldx #90
  jsr Div8
  sta bq0                    ; × 32 (0-32)
  lda bo_pl
  sta p0
  lda bo_pl+2
  sta p0+2
  ldy #2
@c: lda [p0],y
  sta bq1
  stz bq2
  ldx #0                     ; three channels of 5 bits
@ch: lda bq1
  and #31
  A8
  sta WRMPYA
  lda bq0
  sta WRMPYB
  A16
  nop
  nop
  nop
  lda RDMPYL
  lsr
  lsr
  lsr
  lsr
  lsr
  cpx #0
  beq :++
  phx
: asl
  asl
  asl
  asl
  asl
  dex
  bne :-
  plx
: ora bq2
  sta bq2
  lda bq1
  lsr
  lsr
  lsr
  lsr
  lsr
  sta bq1
  inx
  cpx #3
  bne @ch
  tyx
  lda bq2
  sta f:bo_pbuf,x
  iny
  iny
  cpy #32
  bne @c
  lda #^bo_pbuf
  sta t7
  ldx #.loword(bo_pbuf)
  ldy #32
  lda #208
  jsl CgPush
  rts

; BarDraw (bossBar): the name at (8, 4), the bar under it (8×8 tiles from OT_BTX), palette 7: their OAM words are
; kept in bo_bar (rebuilt when the fill changes) and copied in
BarDraw:
  .a16
  .i16
  ; the fill: 102 × hp / max (when hp changes)
  lda bo_hp
  cmp bo_barh
  bne :+
  jmp @copy
: sta bo_barh
  lda bo_hp
  bpl :+
  lda #0
: lsr
  lsr
  lsr
  lsr
  sta bq1                    ; hp
  lda bo_max                 ; (the divisor is 8 bits: a max of 256 or more halves both)
  lsr
  lsr
  lsr
  lsr
  sta bq7
  cmp #256
  bcc :+
  lsr bq7
  lsr bq1
: lda bq1
  asl
  sta bq3                    ; × 2
  asl
  asl
  asl
  asl
  sta bq2                    ; × 32
  asl
  clc
  adc bq2                    ; × 96
  adc bq3
  adc bq3
  adc bq3                    ; + × 6
  sta bq1                    ; hp × 102
  lda bq1
  sta WRDIVL
  lda bq7
  A8
  sta WRDIVB                 ; (16 cycles)
  A16
  nop
  nop
  nop
  nop
  nop
  nop
  nop
  nop
  lda RDDIVL                 ; w (0-102)
  cmp #103
  bcc :+
  lda #102
: cmp bo_barw
  beq @copy
  ldx bo_barw
  sta bo_barw
  cpx #$FFFF
  beq :+
  jsr BarFill                ; (the name stays)
  bra @copy
: jsr BarBuild
@copy:
  ; bo_nbar × 4 bytes to the OAM (the high table's bits are 0: 8×8, x < 256)
  lda oam_n
  clc
  adc bo_nbar
  cmp #129
  bcs @r
  lda oam_n
  asl
  asl
  clc
  adc #.loword(oam)
  tay
  ldx #.loword(bo_bar)
  lda bo_nbar
  asl
  asl
  dec a
  phb
  mvn #^bo_bar, #^oam
  plb
  lda oam_n
  clc
  adc bo_nbar
  sta oam_n
@r: rts

; BarFill: the bar's 13 tiles again after the name (BarBuild made it)
; (X = the old fill: only the tiles about the old and the new fills' ends)
BarFill:
  .a16
  .i16
  txa
  cmp bo_barw
  bcc :+
  lda bo_barw                ; the smaller
: lsr
  lsr
  lsr
  dec a
  bpl :+
  lda #0
: sta bq4                    ; the first tile
  clc
  adc f:bo_nnm
  sta bo_nbar
  txa
  cmp bo_barw
  bcs :+
  lda bo_barw                ; the larger
: lsr
  lsr
  lsr
  inc a
  inc a
  cmp #13
  bcc :+
  lda #13
: sta bq6                    ; past the last
  jsr BarT
  lda f:bo_nnm
  clc
  adc #13
  sta bo_nbar
  rts

; BarBuild: bo_bar = the name's letters then 13 bar tiles (w = bo_barw)
BarBuild:
  .a16
  .i16
  stz bo_nbar
  ldy #0                     ; the name
  lda #8
  sta bq0
@c: tyx
  lda f:bt_name,x
  and #$FF
  beq @bar
  cmp #' '
  beq @sp
  sec
  sbc #32
  tax
  lda f:bt_maps,x
  and #$FF
  clc
  adc #OT_SM
  ora #A_P7
  pha
  lda bo_nbar
  asl
  asl
  tax
  lda #(4+OBJ_TOP)<<8
  ora bq0
  sta f:bo_bar,x
  pla
  sta f:bo_bar+2,x
  inc bo_nbar
@sp: lda bq0
  clc
  adc #8
  sta bq0
  iny
  bra @c
@bar:
  lda bo_nbar
  sta f:bo_nnm
  ; 13 tiles from x 8: the fill over [a, b) of each (a = 1 in the first), b = 9 + w − x
BarTiles:
  stz bq4                    ; j
  lda #13
  sta bq6
BarT:
@t: lda bq4
  asl
  asl
  asl
  clc
  adc #8
  sta bq5                    ; x0
  lda #9
  clc
  adc bo_barw
  sec
  sbc bq5
  bpl :+
  lda #0
: cmp #9
  bcc :+
  lda #8
: ldx bq4
  bne @tl
  cmp #2                     ; (the first: a = 1)
  bcs :+
  lda #0
  bra @tl
: clc
  adc #7
@tl: clc
  adc #OT_BTX
  ora #A_P7
  pha
  lda bo_nbar
  asl
  asl
  tax
  lda #(13+OBJ_TOP)<<8
  ora bq5
  sta f:bo_bar,x
  pla
  sta f:bo_bar+2,x
  inc bo_nbar
  inc bq4
  lda bq4
  cmp bq6
  bcc @t
  rts

; ShotsDraw: the balls in flight and where they come down, the battery
ShotsDraw:
  .a16
  ldx #0
@s: lda sh_k,x
  bne :+
  jmp @n
: phx
  cmp #4
  bcc :+
  jsr MnShotDraw
  jmp @d
: cmp #3
  bne :+
  jmp @cog
: cmp #2
  bne @ball
  ; the battery: the canopy, then the item's own frame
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
  lda bo_k
  asl
  tax
  lda frame
  lsr
  lsr
  lsr
  and #1
  clc
  adc f:CELL_P-2,x
  jsr ShPose
  lda it_tile
  sta spr_tile
  lda #0
  ldx #.loword(SPR_ITEMS)
  ldy #^SPR_ITEMS
  sty t7
  jsl FramePtr
  lda bo_ox
  sta spr_x
  lda bo_oy
  sta spr_y
  lda #A_P6
  sta spr_attr
  jsl DrawFrame
  lda bo_pp                  ; (FramePtr took p1)
  sta p1
  lda bo_pp+2
  sta p1+2
  jmp @d
@ball:
  lda sh_t,x
  bmi :+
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
  lda sh_c,x
  asl
  asl
  clc
  adc #RP_JB
  tay                        ; (not in VRAM yet: the ball as juggled, never nothing)
  clc
  adc #3
  jsr ShPoseOr
  lda 1,s
  tax
: ; the target on the track: blinks every 4 frames, its arrow bobs every 8
  lda sh_lx,x
  cmp #$8000
  bne :+
  jmp @d
:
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
  asl
  sta t0
  lda frame
  lsr
  lsr
  lsr
  and #1
  clc
  adc t0
  pha                        ; (not in VRAM yet: its other colour, never nothing)
  eor #2
  clc
  adc #RP_MARK
  tay
  pla
  clc
  adc #RP_MARK
  jsr ShPoseOr
  jmp @d
@cog:
  ; a cog: its turn, its light bar while lit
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
  lda sh_cap,x
  beq :+
  jsr CkCapBar
  clc
  adc #CK_CB
  jsr ShPose
  lda 1,s
  tax
: lda sh_c,x                ; (its turn; when that picture is not in VRAM yet, the last one drawn: the cogs
  xba                        ; vanished every other frame while the slots were full, こあ 2026-12-18)
  and #7
  clc
  adc #CK_COG
  pha
  lda oam_n
  sta f:ck_n
  lda 3,s
  tax
  pla
  pha
  jsr ShPose
  lda 3,s
  tax
  lda oam_n                  ; (all its pieces in: the last one drawn now)
  sec
  sbc f:ck_n
  beq @cf
  cmp #4                     ; (a cog is 4 pieces)
  bne @cp
  pla
  sta f:ck_lp,x
  bra @d
@cp: lda f:ck_n               ; (some: those hidden)
  tay
: tya
  asl
  asl
  tax
  lda #$E000
  sta oam,x
  iny
  cpy oam_n
  bne :-
  lda 3,s
  tax
@cf: pla
  lda f:ck_lp,x
  beq @d
  jsr ShPose
@d: plx
@n: inx
  inx
  cpx #BSHOT*2
  beq :+
  jmp @s
: rts

CELL_P: .word RP_CELL, CK_CELL, ST_CELL, MN_CELL   ; the battery's canopy, per boss

; MidDraw (drawMidnight): in front first: the "!" of a wind-up, the juggled balls, the raised hat; then the body
MidDraw:
  .a16
  lda bo_ox
  sta bq6
  lda bo_oy
  sta bq7
  ; the wind-up's "!" over his hand (x − 32, y − 6, bobbing 1 px every 4 frames)
  lda bo_wind
  beq @nb
  lda bo_on
  cmp #B_FIGHT
  bne @nb
  lda frame
  lsr
  lsr
  and #1
  sta t0
  clc
  adc #RP_BANG
  pha
  lda bq7
  sec
  sbc #6
  sec
  sbc t0
  sta bo_oy
  lda bq6
  sec
  sbc #32
  sta bo_ox
  pla
  jsr BossPose
@nb:
  ; the balls out: bqa = the colours still waiting their turn in his hand (sh_t < 0), bqb = any out. (こあ 2026-12-19
  ; 「弾が消えることがある」: a ball waiting to be thrown was drawn nowhere, the 2nd and 3rd blinking out for 24 / 48
  ; frames; and a thrown ball's picture came into VRAM only once it flew, so its first frames were missing.)
  stz bqa
  stz bqb
  lda bo_on
  cmp #B_FIGHT
  beq :+
  jmp @jx
: ldx #0
@bl: lda sh_k,x
  cmp #1
  bne @bn
  sta bqb
  lda sh_t,x
  bpl @bn
  lda sh_c,x
  jsr Bit1
  tsb bqa
@bn: inx
  inx
  cpx #BSHOT*2
  bne @bl
  ; from the wind-up on, while any ball is out: the thrown balls' pictures and their targets kept in VRAM (the
  ; target's four pictures take turns, each 4 frames in 16: unused for 12 they could be put out and miss a turn)
  lda bo_wind
  ora bqb
  beq @nt
  ldx #0                     ; (the three balls' flight pictures, the target's four)
: phx
  txa
  clc
  adc #RP_MARK
  jsr BossTouch
  lda 1,s
  cmp #3
  beq :+
  asl
  asl
  clc
  adc #RP_JB+3
  jsr BossTouch
: plx
  inx
  cpx #4
  bne :--
@nt: lda bqb
  bne @jw                    ; (balls out: only those still waiting)
  lda bo_st
  cmp #2
  bne :+
  jmp @jx                    ; (the hat up: no juggling)
: lda #7
  sta bqa
@jw: lda bqa
  bne :+
  jmp @jx
:
  ; three balls round his left hand: a = f / 7 + k × 2.09, (7, 12) about (x − 32, y + 28); winding up f / 3,
  ; (9, 16) about y + 20, glowing
  lda frame
  ldy #$05D2
  ldx bo_wind
  beq :+
  ldy #$0D95
: jsr Ang
  sta bq8
  stz bq9                    ; k
@j: lda bq8
  clc
  adc #64
  jsr SinA                   ; cos
  ldy #7
  ldx bo_wind
  beq :+
  ldy #9
: jsr MulF2
  clc
  adc bq6
  sec
  sbc #32
  sta bo_ox
  lda bq8
  jsr SinA
  ldy #12
  ldx bo_wind
  beq :+
  ldy #16
: jsr MulF2
  clc
  adc bq7
  ldx bo_wind
  bne :+
  clc
  adc #8
: clc
  adc #20
  sta bo_oy
  lda bq9
  jsr Bit1
  bit bqa
  beq @jn                    ; (thrown, or not his to throw now)
  lda bq9
  asl
  asl
  clc
  adc #RP_JB
  ldx bo_wind
  beq :++
  inc a                      ; glowing: l, m every other 2 frames
  tax
  lda frame
  and #2
  bne :+
  inx
: txa
: jsr BossPose
@jn: lda bq8
  clc
  adc #85                    ; 2.09 rad
  sta bq8
  inc bq9
  lda bq9
  cmp #3
  beq @jx
  jmp @j
@jx: lda bo_st
  cmp #2
  beq @hat
  jmp @body
@hat:
  ; the raised hat, up 10 px over the first 10 frames, tilting (sin(f / 7) × 1.5 at its crown): its upright picture
  ; with the top row of pieces shifted round(tl) and the middle row round(tl / 2)
  lda frame
  ldy #$05D2
  jsr Ang
  jsr SinA
  sta t0
  asl
  clc
  adc t0                     ; 3 s
  sta t0
  clc
  adc #256
  jsr BAsr8
  cmp #$8000
  ror
  sta bo_shx2                ; round(3 s / 512)
  lda t0
  clc
  adc #512
  jsr BAsr8
  cmp #$8000
  ror
  cmp #$8000
  ror
  sta bo_shx                 ; round(3 s / 1024)
  lda #.loword(-60)
  sta bo_shy2
  lda #.loword(-44)
  sta bo_shy
  lda #128-44
  sta bo_shyb
  lda bo_t
  cmp #10
  bcc :+
  lda #10
: eor #$FFFF
  sec
  adc #10
  clc
  adc bq7
  sta bo_oy
  lda bq6
  sta bo_ox
  lda #RP_HAT+2
  jsr BossPose
  lda #.loword(-128)
  sta bo_shy
  sta bo_shy2
  stz bo_shyb
@body:
  lda bq6
  sta bo_ox
  lda bq7
  sta bo_oy
  ; the flutter's phase (sin(f / 9)), the eyes' glow ((f >> 3) & 1) or the roar (|sin(f / 6)|), the hit flash
  lda frame
  ldy #$0487
  jsr Ang
  sta t0
  asl
  adc t0
  asl                        ; × 6
  xba
  and #$FF
  sta bq8
  asl
  asl
  adc bq8
  asl                        ; × 10
  sta bq8
  stz bq9
  lda bo_hit
  beq :+
  lda frame
  and #2
  beq :+
  inc bq9
: lda bo_st
  cmp #2
  beq @o
  lda frame
  lsr
  lsr
  and #2                     ; eye × 2
  bra @p
@o: lda frame
  ldy #$06CA
  jsr Ang
  jsr SinA
  bpl :+
  eor #$FFFF
  inc a
: ldx #4
  cmp #64
  bcc :+
  ldx #6
  cmp #192
  bcc :+
  ldx #8
: txa
@p: clc
  adc bq8
  adc bq9
  jsr BodyPose
  jmp BodyDraw

; ClockDraw (drawCuckoo): in front first: the pointer at the bob and its LIGHT IT!, the "CUCKOO!" pop, the hands, the
; cuckoo on its perch, the dancers, the crown's twinkle; then the body (the house, the door, the dial: cells); behind
; it the bob (and its glow), the rod, the weights. The hit flash: OBJ palette 5 white and the body's palette A pieces
; drawn in it (bo_fo).
ClockDraw:
  .a16
  .i16
  lda bo_ox
  sta bq6                    ; x
  lda bo_oy
  sta bq7                    ; y
  ; the flash (hit, every other 2 frames)
  stz bq3
  lda bo_on
  cmp #B_FIGHT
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
  ldx #.loword(BOSS_FLASH)+32  ; (KING CUCKOO's: the second)
  bra :++
: lda bo_pl+2
  sta t7
  ldx bo_pl
: ldy #32
  lda #208
  jsl CgPush
@pal:
  ; the wobble on the hour (round(sin(f / 2)))
  stz bq5
  lda bo_st
  cmp #2
  bne :+
  lda frame
  ldy #$1460
  jsr Ang
  jsr SinA
  clc
  adc #128
  jsr BAsr8
  sta bq5
: lda bq6
  clc
  adc bq5
  sta bq4                    ; X (wobbling)
  lda bq6
  clc
  adc ck_bx
  sta bq8                    ; the bob
  lda bq7
  clc
  adc #52
  adc ck_by
  sta bq9
  ; the pointer while it swings live (blinking every 8 frames), LIGHT IT! the first two times
  lda bo_on
  cmp #B_FIGHT
  bne @np
  lda bo_hit
  bne @np
  lda bo_st
  cmp #1
  bne @np
  lda frame
  and #8
  bne :+
  lda #CK_PTR                ; (blinked off: its pieces kept in VRAM all the same)
  jsr BossTouch
  lda #CK_LIT
  jsr BossTouch
  bra @np
: lda bq8
  sec
  sbc #13
  sta bo_ox
  lda bq9
  sta bo_oy
  lda #CK_PTR
  jsr BossPose
  lda bo_cyc
  cmp #2
  bcs @np
  lda bq8
  sec
  sbc #25
  sta bo_ox
  lda bq9
  clc
  adc #12
  sta bo_oy
  lda #CK_LIT
  jsr BossPose
@np:
  lda ck_tt
  beq :+
  lda ck_tx
  sec
  sbc cam_x+2
  sta bo_ox
  lda ck_ty
  jsr BAsr4
  sec
  sbc cam_y+2
  clc
  adc #OBJ_TOP-8
  sta bo_oy
  lda #CK_CK
  jsr BossPose
:
  ; the hands about the dial (X, y + 31): the minute hand f / 12 (f / 3 on the hour), the hour hand f / 70
  lda bq4
  sta bo_ox
  lda bq7
  clc
  adc #31
  sta bo_oy
  lda frame
  ldy #$0365
  ldx bo_st
  cpx #2
  bne :+
  ldy #$0D95
: jsr Ang
  jsr Hand12
  asl
  clc
  adc #CK_MH
  jsr BossPose
  lda frame
  ldy #$0095
  jsr Ang
  jsr Hand12
  asl
  clc
  adc #CK_HH
  jsr BossPose
  ; the cuckoo out of its door by out = min(14, (t − 8) × 2, (142 − t) × 2) px on the hour, beak snapping (f >> 2)
  stz bqa
  lda bo_st
  cmp #2
  bne @nob
  lda bo_t
  sec
  sbc #8
  asl
  sta bqa
  lda #142
  sec
  sbc bo_t
  asl
  cmp bqa
  bpl :+
  sta bqa
: lda bqa
  bpl :+
  lda #0
: cmp #15
  bcc :+
  lda #14
: sta bqa
  beq @nob
  lda bq4
  sec
  sbc bqa
  sta bo_ox
  lda bq7
  sta bo_oy
  lda frame
  lsr
  lsr
  and #1
  clc
  adc #CK_BIRD
  jsr BossPose
  lda bq4
  sta bo_ox
  lda bqa
  lsr
  dec a
  clc
  adc #CK_PR
  jsr BossPose
@nob:
  ; the dancers on the balcony (X ∓ 17 ± round(sin(tw) × 6), y + 50; tw = f / 40, f / 6 on the hour)
  lda frame
  ldy #$0105
  ldx bo_st
  cpx #2
  bne :+
  ldy #$06CA
: jsr Ang
  jsr SinA
  sta bqd                    ; × 6
  asl
  clc
  adc bqd
  asl
  clc
  adc #128
  jsr BAsr8
  sta bqb
  lda bq7
  clc
  adc #50
  sta bo_oy
  lda bq4
  sec
  sbc #17
  clc
  adc bqb
  sta bo_ox
  lda #CK_DN
  jsr BossPose
  lda bq7
  clc
  adc #50
  sta bo_oy
  lda bq4
  clc
  adc #17
  sec
  sbc bqb
  sta bo_ox
  lda #CK_DN
  jsr BossPose
  ; the crown's twinkle when (f >> 3) % 5 = 0
  lda frame
  lsr
  lsr
  lsr
  sta WRDIVL
  A8
  lda #5
  sta WRDIVB
  A16
  lda bq4                    ; (16 cycles)
  sta bo_ox
  lda bq7
  sec
  sbc #30
  sta bo_oy
  nop
  nop
  nop
  lda RDMPYL                 ; (the remainder)
  bne :+
  lda #CK_TW
  jsr BossPose
:
  ; the body: the eyes (red when angry or chiming), the door (open while the cuckoo is out)
  stz bqb
  lda bo_st
  cmp #2
  beq @red
  lda bo_max
  lsr
  cmp bo_hp
  beq :+
  bcs @red
: bra :+
@red: inc bqb
  inc bqb
: lda bqa
  beq :+
  inc bqb
: lda bq4
  sta bo_ox
  lda bq7
  sta bo_oy
  lda bq3
  beq :+
  lda #$0200
: sta bo_fo
  lda bqb
  jsr BodyPose
  jsr BodyDraw
  stz bo_fo
  lda bo_pp                  ; (BossPose reads p1)
  sta p1
  lda bo_pp+2
  sta p1+2
  ; the bob: lit (flash), live (wincing while hit), dark after it falls; its glow while it swings live
  lda bq8
  sta bo_ox
  lda bq9
  sta bo_oy
  ldx #0                     ; live
  lda bo_on
  cmp #B_FIGHT
  bne :+
  lda bo_st
  cmp #1
  bne :+
  inx
: stx bqb
  lda #CK_BF
  ldy bq3
  bne @bob
  lda bo_hit
  beq :+
  lda #CK_BW
  ldy bqb
  bne @bob
  lda #CK_BE
  bra @bob
: lda #CK_BL
  ldy bqb
  bne @bob
  lda #CK_BD
@bob: jsr BossPose            ; (live: with its glow)
  lda bqb                    ; (the other state's pictures kept in VRAM: no frame without the bob when it changes)
  bne :+
  lda #CK_BL
  jsr BossTouch
  lda #CK_BW
  jsr BossTouch
  bra :++
: lda #CK_BD
  jsr BossTouch
  lda #CK_BE
  jsr BossTouch
:
  ; the rod: three 16 px stretches at 8, 24, 40 from the pivot, at the nearest of 12 slants
  lda ck_pa
  ldy #36
  jsr MulF2
  clc
  adc #1408+128
  bpl :+
  lda #0
: jsr BAsr8
  cmp #12
  bcc :+
  lda #11
: clc
  adc #CK_ROD
  sta bqc
  ; (d × sin and d × cos for d = 8, 24, 40: from 8 × them, adding 16 × them)
  lda ck_sn
  asl
  asl
  asl
  sta bqd
  asl
  sta bqe
  lda ck_cs
  asl
  asl
  asl
  sta bqf
  asl
  sta bqg
  lda #3
  sta bqb
@rod: lda bqd
  clc
  adc #128
  jsr BAsr8
  clc
  adc bq6
  sta bo_ox
  lda bqf
  clc
  adc #128
  jsr BAsr8
  clc
  adc bq7
  adc #52
  sta bo_oy
  lda bqc
  jsr BossPose
  lda bqd
  clc
  adc bqe
  sta bqd
  lda bqf
  clc
  adc bqg
  sta bqf
  dec bqb
  bne @rod
  ; the weights on their chains (x ∓ 15; the cone at y + 70 + round(sin(f / 30 + ph) × 3), ph 0 / 2)
  lda frame
  ldy #$015C
  jsr Ang
  sta bqh
  stz bqb
@wt: lda bqh
  ldx bqb
  beq :+
  clc
  adc #81                    ; (2 rad)
: jsr SinA
  sta bqd                    ; × 3
  asl
  clc
  adc bqd
  clc
  adc #128
  jsr BAsr8
  sta bqc                    ; d
  lda #.loword(-15)
  ldx bqb
  beq :+
  lda #15
: clc
  adc bq6
  sta bo_ox
  lda bq7
  clc
  adc #54+16
  adc bqc
  sta bo_oy
  lda #CK_WK                 ; (in front of its chain)
  jsr BossPose
  lda bq7
  clc
  adc #54
  sta bo_oy
  lda #CK_WC
  jsr BossPose
  inc bqb
  lda bqb
  cmp #2
  bcc @wt
  rts

; Hand12: A = an angle in steps (0-255) → the nearest of 12 (0-11)
Hand12:
  .a16
  sta t0
  asl
  adc t0
  clc
  adc #32
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  cmp #12
  bcc :+
  lda #0
: rts

; BossPose: A = a small picture's pose, bo_ox / bo_oy = its origin on screen. Each 16×16 piece from its slot, or
; wanted (bo_miss: loaded by BossUpload). Pieces above bo_shy2 / bo_shy are shifted bo_shx2 / bo_shx (the hat's tilt).
; (The slots' tables in the high RAM by long addressing; OAM and the rest in the low RAM.)
BossPose:
  .a16
  .i16
  asl
  tay
  lda [p1],y
  tay
  lda [p1],y
  and #$FF
  bne :+
  rts
: sta bo_e
  clc                        ; (no more than OAM still takes, or bo_lim: no check per piece)
  adc oam_n
  cmp f:bo_lim1
  bcc :+
  lda f:bo_lim
  sec
  sbc oam_n
  beq @x0
  bmi @x0
  sta bo_e
: iny
  ; (the offsets are stored + 128: the origin − 128, the tilt's rows + 128)
  lda bo_ox
  sec
  sbc #128
  sta bo_oxb
  lda bo_oy
  sec
  sbc #128
  sta bo_oyb
  lda oam_n                  ; (the OAM offset while it runs; bo_shyb = bo_shy + 128 is set with bo_shy)
  asl
  asl
  sta bo_oo
  bra @e
@x0: rts
@tilt:
  ; A = dy + 128 (above bo_shy): shifted bo_shx, or above bo_shy2 bo_shx2
  pha
  sec
  sbc #128
  cmp bo_shy2
  bpl :+
  lda t0
  clc
  adc bo_shx2
  bra :++
: lda t0
  clc
  adc bo_shx
: sta t0
  pla
  bra @ty
@pm: inc bo_mc               ; (missing, counted in bo_mc: the piece | its palette << 15, for BossUpload; once a frame — its pc_used,
  lda frame
  cmp f:pc_used,x            ; unused while it is out of VRAM, marks it wanted — not looked up in the list each time)
  beq @sk
  sta f:pc_used,x
  lda bo_nmiss
  cmp #BMISS*2
  bcs @sk
  lda [p1],y
  and #$1FF
  sta bo_pc0
  iny
  iny
  lda [p1],y
  dey
  dey
  lsr
  bcc :+
  lda #$8000
  tsb bo_pc0
: dey
  dey
  ldx bo_nmiss
  lda bo_pc0
  sta bo_miss,x
  inx
  inx
  stx bo_nmiss
  bra @sk

@sk: jmp @n
; each piece: Y = its entry (dx + 128, dy + 128, piece, palette, cell)
@e: lda [p1],y
  tax
  and #$FF
  clc
  adc bo_oxb
  sta t0
  clc
  adc #16                    ; on screen at all? (x −16 … 255)
  cmp #256+16
  bcs @n
  txa
  xba
  and #$FF
  cmp bo_shyb                ; (the hat's tilt: only above bo_shy)
  bcc @tilt
@ty: clc
  adc bo_oyb
  sta t1
  clc
  adc #16
  cmp #224+16
  bcs @n
  iny
  iny
  lda [p1],y                 ; the piece
  asl
  tax
  lda f:pc_attr,x            ; (its tile and attributes while in VRAM)
  beq @pm
  sta t2
  lda frame
  sta f:pc_used,x
  lda bo_k                   ; (bits 6-7 of its palette byte: flipped h / v, THE MANOR's furniture only)
  cmp #4
  bne @nf
  iny
  iny
  lda [p1],y
  dey
  dey
  and #$C0
  xba
  tsb t2
@nf: lda t2
  ldx bo_oo
  sta oam+2,x
  A8
  lda t0
  sta oam,x
  lda t1
  sta oam+1,x
  A16
  txa
  clc
  adc #4
  sta bo_oo
  lda t0+1                   ; x bit 8 when left of the screen (the size bits: HiBig, after the boss's sprites)
  lsr
  bcs @xb
@xr: iny
  iny
  iny
  iny
  dec bo_e
  bne @e
  bra @d
@n: tya                      ; (Y at the entry's start: the next)
  clc
  adc #6
  tay
  dec bo_e
  beq @d
  jmp @e
@d: lda bo_oo
  lsr
  lsr
  sta oam_n
  rts
@xb: txa
  lsr
  lsr
  lsr
  lsr
  pha
  txa
  and #12
  ora #1
  tax
  A8
  lda f:HIB,x
  plx
  ora oam+512,x
  sta oam+512,x
  A16
  bra @xr
; BossTouch: A = a small picture's pose not drawn this frame (blinking): its pieces in VRAM count as used
BossTouch:
  .a16
  .i16
  tax                        ; (every 8 frames: kept for the 8 to come)
  lda frame
  and #7
  beq :+
  rts
: txa
  asl
  tay
  lda [p1],y
  tay
  lda [p1],y
  and #$FF
  beq @r
  sta bo_e
  iny
@l: iny
  iny
  lda [p1],y
  and #$1FF
  asl
  tax
  lda f:pc_attr,x
  beq @w
  lda frame
  clc
  adc #8
  sta f:pc_used,x
@n: iny
  iny
  iny
  iny
  dec bo_e
  bne @l
@r: rts
@w: ; (not in: wanted, as BossPose's misses, after them)
  txa
  lsr
  sta bo_pc0
  iny
  iny
  lda [p1],y                 ; its palette
  dey
  dey
  lsr
  bcc :+
  lda #$8000
  tsb bo_pc0
: lda bo_nmiss
  cmp #BMISS*2
  bcs @n
  ldx #0
: cpx bo_nmiss
  beq :+
  lda bo_miss,x
  cmp bo_pc0
  beq @n
  inx
  inx
  bra :-
: lda bo_pc0
  sta bo_miss,x
  inx
  inx
  stx bo_nmiss
  bra @n

; BossPut: a 16×16 sprite (t0 = x, t1 = y on screen, both checked by the caller; t2 = tile | attr << 8). Keeps X, Y.
BossPut:
  .a16
  .i16
  lda oam_n
  cmp #128
  bcs @r
  phx
  phy
  tax
  asl
  asl
  tay
  A8
  lda t0
  sta oam,y
  lda t1
  sta oam+1,y
  A16
  lda t2
  sta oam+2,y
  ; its two high bits (big, x bit 8) to their place: HIB[(n & 3) × 4 + bits]
  txa
  lsr
  lsr
  tay
  txa
  and #3
  asl
  asl
  ora #2
  sta t4
  lda t0
  xba
  and #1
  ora t4
  tax
  A8
  lda f:HIB,x
  ora oam+512,y
  sta oam+512,y
  A16
  inc oam_n
  ply
  plx
@r: rts
HIB: .byte 0, 1, 2, 3, 0, 4, 8, 12, 0, 16, 32, 48, 0, 64, 128, 192
