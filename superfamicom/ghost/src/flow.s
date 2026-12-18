; GHOST TRAIN (SFC) — the game's flow: a stage from its intro through play, a miss, the station (game.js loadStage /
; spawnAt / step / stepPlay / die / stepDying / stepClear)

M_INTRO = 0
M_PLAY = 1
M_DYING = 2
M_CLEAR = 3
M_OVER = 4
WHY_GHOST = 0
WHY_FALL = 1
MAX_ITEMS = 160

.segment "BSS"
mode: .res 2
mt: .res 2                ; frames in this mode
stage: .res 2
round: .res 2
lives: .res 2
tickets: .res 2
cpi: .res 2               ; checkpoints passed
cp_x: .res 2              ; the last one's x (-200 = the start)
miss: .res 2
why: .res 2
t_play: .res 4            ; the stage clock (frames)
next_life: .res 4         ; BCD
it_got: .res MAX_ITEMS
d_vy: .res 2              ; dying: the cart's flight (8.8)
it_i0: .res 2             ; the first item not left behind
cont: .res 2              ; continues left (contStock: 1 until plays are kept)
.segment "CODE"

GameStart:
  AI16
  jsl ScreenOff
  jsl VideoInit
  jsl HdmaInit
  stz stage
.ifdef STAGE_TEST
  lda #STAGE_TEST           ; (a test build: start at this stage)
  sta stage
.endif
  lda #1
.ifdef ROUND_TEST
  lda #ROUND_TEST           ; (a test build: start in this round)
.endif
  sta round
.ifdef GM_TEST
  lda #GM_TEST              ; (a test build: this mode)
  sta f:gm
.endif
  lda #3
  sta lives
  lda f:dbg_go               ; (the debug mode's choices: debug.s)
  beq :+
  lda #0
  sta f:dbg_go
  lda f:dbg_st
  sta stage
  lda f:dbg_rd
  sta round
  lda f:dbg_gm
  sta f:gm
  lda f:dbg_lv
  sta lives
:
  jsl MnGameStart            ; (menu.s: the continues, the mode's best, the play counted)
  lda #0
  sta f:sc_on
  sta f:sc_rd
  sta f:sc_dk
  jsl GameClearL
  stz score
  stz score+2
  lda #$0000                 ; first extra life at 50000, then every 200000 (BCD; bitbox-ghost-spec §7)
  sta next_life
  lda #$0005
  sta next_life+2
GameStage:
  jsl StageBegin
@loop:
  AI16
  lda pad
  sta in_bits
  lda pad_new
  sta in_new
  lda mode                   ; START in play: the pause (bitbox app.js: the song holds, Chip.sfx('pause'))
  cmp #M_PLAY
  bne :+
  lda in_new
  and #PAD_START
  beq :+
  jsl GamePause
:
  inc mt
  lda mode
  asl
  tax
  VMARK 0
  jsr (.loword(MODES),x)
  VMARK 1
  jsl CardStep
  ; the picture
  jsr PopStep
  jsr FxStep
  VMARK 2
.ifdef SLOW
  ldx #SLOW
: dex
  bne :-
.endif
  VMARK 44
  jsl StageScroll
  VMARK 45
  jsl BossUpload             ; (after the columns: it loads less when they took long)
  jsl GxFrame                ; (the ghosts' tiles the stage card borrowed: back)
  VMARK 3
  jsl OamBegin
  jsl CardDraw               ; (first: in front of all)
  jsl TutDrawL
  jsl TallyDraw
  jsr HudSprites
  VMARK 4
  jsl SceneDraw
  VMARK 5
  lda f:sc_on                ; CONTINUE?: the scene's sprites only (it has its own cart, and the tiles of the rest)
  beq :+
  jsl BeamBuild
  VMARK 6
  jmp @hud
:
  lda card_on                ; a card borrows the pops' font and the ghosts' tiles and palettes (the tally too)
  bne :+
  lda #56
  jsr TlAfter
  bne :+
  jsr PopDraw
: jsr FxDraw
  VMARK 46
  jsl DrawCart
  VMARK 47
  jsl BeamBuild
  VMARK 48
  jsl CardHdma
  jsl TallyHdma
  lda card_on
  bne :+
  lda #16
  jsr TlAfter
  bne :+
  jsl GhostDraw
: VMARK 49
  jsr ItemsDraw
  lda card_on
  and card_fresh             ; (a stage's first card borrows the checkpoint's tiles too)
  bne :+
  lda #1
  jsr TlAfter
  bne :+
  jsr CpDraw
  jsr LampDraw
  jsr DashDraw
: VMARK 40
  jsl BossDraw
  VMARK 41

@hud: jsl HudUpdate
  VMARK 7
  jsl TallyPrio
.ifdef CFT
  A8
  lda f:$002137
  lda f:$00213F
  lda f:$00213D
  xba
  lda f:$00213D
  and #1
  xba
  A16
  sta f:$7FE000
.endif
  lda card_on                ; (the card whole: what is behind it gives way on a full line)
  beq :+
  jsl CardFit
:
.ifdef CFT
  A8
  lda f:$002137
  lda f:$00213F
  lda f:$00213D
  xba
  lda f:$00213D
  and #1
  xba
  A16
  sta f:$7FE002
.endif
  jsl OamEnd
  VMARK 8
  jsl CardTick
  lda f:sc_on                ; the set pieces' bulbs (lamps.s; not under the tally's palettes nor CONTINUE?'s)
  bne @lx
  lda #16
  jsr TlAfter
  bne :+
  lda f:ld_shed              ; (frames running late: the bulbs every other frame)
  beq @lg
  lda frame
  lsr
  bcs :+
@lg: jsl LampsStep
  bra :+
@lx: lda #$FFFF
  sta f:lm_st                ; (after the scene: all again)
  sta f:lm_st+2
  sta f:lm_st+4
  sta f:lm_st+6
:
  jsl RowWinLate             ; (the world's row window: a step left for the frame's end)
  lda mode                   ; (in play: a column ahead, when the frame has time)
  cmp #M_PLAY
  bne :+
  jsl LayerAhead
:
.ifdef VPROF
  lda vq_bytes               ; (a test build: the frame's uploads)
  sta f:$7FE030
  lda vq_n
  sta f:$7FE032
  lda cg_n
  sta f:$7FE034
.endif
  lda nmi_count              ; (an NMI went by while the frame ran: it is late, the next one is lost → shed a while)
  cmp f:ld_nmi
  beq :+
  lda #LD_SHED_T
  sta f:ld_shed
:
.ifdef CFT
  A8
  lda f:$002137
  lda f:$00213F
  lda f:$00213D
  xba
  lda f:$00213D
  and #1
  xba
  A16
  sta f:$7FE004
.endif
  inc frame
  jsl WaitFrame
  lda nmi_count
  sta f:ld_nmi
  lda f:ld_shed
  beq :+
  dec a
  sta f:ld_shed
: lda mode
  cmp #M_OVER
  bne :+
  lda mt
  cmp #300
  bcc :+
.ifdef STAGE_TEST
  jml GameStart
.else
  jml AfterGame              ; (menu.s: the name entry, BEST 10, the title)
.endif
: lda next_st
  bne :+
  jmp @loop
: stz next_st
  jmp GameStage
MODES: .word .loword(StepIntro), .loword(StepPlay), .loword(StepDying), .loword(StepClear), .loword(StepOver), .loword(StepCont)

.segment "BSS"
next_st: .res 2
.segment "CODE"

; ---- the tutorial (the select's TUTORIAL: startTutorial): lesson 1, then the game's loop (tut.s) ----
TutStart:
  AI16
  jsl ScreenOff
  jsl VideoInit
  jsl HdmaInit
  jsl TutBeginL
  jmp GameStage

; ---- a stage from the start (loadStage(true)) ----
StageBegin:
  AI16
  jsl ScreenOff
  lda stage
  jsl StageLoad
  jsl LampsInit
  jsl SprLoad
  jsl GhostLoad
  jsl ThingsLoad
  jsl BossLoad
  jsl HudInit
  ldx #0
@gg: stz got_g,x
  inx
  inx
  cpx #GOT_MAX
  bne @gg
  stz uniq
  stz tier_f
  ldx #0
@g: stz it_got,x
  inx
  inx
  cpx #MAX_ITEMS
  bne @g
  stz cpi
  stz it_i0
  lda #.loword(-200)
  sta cp_x
  stz tickets
  stz caught
  stz miss
  stz t_play
  stz t_play+2
  lda #BAT_FULL
  sta bat
  jsr SpawnAt
  stz mode
  stz mt
  jsl StageScrollNow
  jsl ObjBackup
  lda stage
  asl
  jsl CardStart
  lda f:tut_on               ; (a lesson: no card, its song runs on; tut.s)
  beq :+
  jsl TutLoadL
  bra :++
: MUS MUS_START              ; (loadStage: Chip.stop(); Chip.play('start'))
: jsl ScreenOn
  rtl

; SpawnAt: the cart at the last checkpoint with a clean screen (spawnAt)
SpawnAt:
  .a16
  .i16
  stz it_i0
  jsl ThingsClear
  lda cp_x
  sta ab_x
  lda cpi
  jsl SpawnAfterBossL
  jsl CartSpawn
  jsl BossRespawn
  jsl EnReset                ; (the hazards gone, none waiting)
  ; ghosts gone; the waves from cp + 260 on
  ldx #0
@g: stz g_st,x
  inx
  inx
  cpx #MAXG*2
  bne @g
  stz wi
@w: lda wi
  cmp [waves_p]
  bcs @wd
  asl
  sta t0
  asl
  asl
  adc t0
  inc a
  inc a
  tay
  lda ab_x
  clc
  adc #260
  sta t0
  lda [waves_p],y
  sec
  sbc t0
  bpl @wd
  inc wi
  bra @w
@wd:
  lda #0
  sta f:tk_ch
  sta f:tk_ct
  lda #.loword(-20)
  sta aim
  stz lit
  stz chain
  lda bat
  cmp #60*256
  bcs :+
  lda #60*256
  sta bat
: jsl CamSnap
  rts

.segment "CODE3"
; GameClearL (GameStart): the debug mode starts a game from wherever the last frame was: a lesson, the tally, a card
; had gone on into the new game (a lesson's TUTORIAL and no card; こあ 2026-12-18)
GameClearL:
  AI16
  lda #0
  sta f:tut_on
  sta f:tut_ban
  stz tl_on
  stz card_on
  stz card_rst
  rtl
; SpawnAfterBossL: A = the spawn number (cpi) → the one to use. A miss (or a continue) after the boss fell starts again
; on the straight just before the station, past every lap (the stage's last spawn, tools/course.js; game.js spawnAt):
; the laps all look alike, so riding them again with no boss reads as an endless loop (こあ 2026-12-13, and 2026-12-18
; 「ステージ8：ボス戦後に落ちてミスしたら永久ループ突入」). ab_x: the spawn's x (the waves start from it)
SpawnAfterBossL:
  .a16
  .i16
  pha
  lda st_lap
  beq @k
  lda bo_on
  cmp #B_DEAD
  bne @k
  pla
  lda [spawns_p]
  and #$FF
  dec a
  pha
  asl
  asl
  inc a
  inc a
  inc a
  tay
  lda [spawns_p],y
  sta ab_x
@k: pla
  rtl
.segment "BSS"
ab_x: .res 2
.segment "CODE"

; ---- the intro: the camera settles, the card (130 frames) ----
StepIntro:
  .a16
  stz lit
  jsl CamStep
  lda mt
  cmp intro_len
  bcc :+
  lda #M_PLAY
  sta mode
  stz mt
  lda f:tut_on
  bne :+
  lda bo_on                  ; (the boss gone: the station is a second away, the jingle rings on into the clear's)
  cmp #B_DEAD
  beq :+
  jsl SndStage               ; (Chip.play(this.def().music); a lesson's runs on)
: rts

; ---- play (stepPlay) ----
StepPlay:
  .a16
  ; the clock
  inc t_play
  bne :+
  inc t_play+2
: lda in_new
  and #PAD_LIGHT
  beq :+
  stz chain                  ; a new press of the light starts a new chain
:
.ifdef AUTOJUMP
  ldx c_rail                 ; (a test build: jump AUTOJUMP px before a broken rail's end, held while in the air)
  cpx #$FFFF
  bne :+
  lda #PAD_JUMP
  tsb in_bits
  bra :++
:
  lda rails+9,x
  and #$FF
  bne :+
  lda rails+2,x
  sec
  sbc c_x+1
  cmp #AUTOJUMP
  bcs :+
  lda #PAD_JUMP
  tsb in_bits
  tsb in_new
:
.endif
  lda f:dbg_inv              ; (the debug mode's no misses: the gaps jumped)
  beq :+
  jsl DbJumpL
:
  jsl CartStep
  jsr CartFx
  lda c_inv
  beq :+
  dec c_inv
: jsl Light
  jsl BatStep
  jsr CpStep
  jsr ItemStep
  jsl WaveStep
  jsl CamStep
  jsl GhostStep
  VMARK 42
  jsl BossStep
  VMARK 43
  lda stage                  ; (the bonus stage: mode.s BonusStepL, carry set → the tally)
  cmp #16
  bne :+
  jsl BonusStepL
  bcs @clr
: lda hit_flag
  ora bo_kill
  beq :+
  lda #WHY_GHOST
  jmp Die
: ; fell off the bottom
  lda st_h
  clc
  adc #24
  asl
  asl
  asl
  asl
  asl
  asl
  cmp c_y
  bcs :+
  lda #WHY_FALL
  jmp Die
: lda f:tut_on               ; (a lesson: its goal instead of the station's tally: tut.s)
  beq :+
  jsl TutStepL
  rts
: ; the station
  lda st_goal
  beq :+
  lda c_x+1
  sec
  sbc st_goal
  bmi :+
@clr: lda #M_CLEAR
  sta mode
  stz mt
  stz lit
  MUS MUS_CLEAR
: rts

; checkpoints: passing one moves the restart there
CpStep:
  .a16
  lda [cps_p]
  and #$FF
  cmp cpi
  beq @d
  bcc @d
  lda cpi
  asl
  asl
  inc a
  tay
  lda [cps_p],y
  sta t0
  lda c_x+1
  sec
  sbc t0
  bmi @d
  lda t0
  sta cp_x
  inc cpi
  SFX SFX_CP
  lda c_y
  jsr Asr6s
  sec
  sbc #70
  tay
  ldx cp_x
  lda #PK_CHECK
  jmp PopAdd
@d: rts

; items: |x − C.x| < 14 and C.y − 34 < y < C.y + 4 (they are in x order: it_i0 is the first not yet left behind)
ItemStep:
  .a16
  lda f:tk_ct                ; (the ticket chain's 50 frames)
  beq :+
  dec a
  sta f:tk_ct
: lda c_y
  jsr Asr6s
  sta t2                     ; cart y (px)
  ; move it_i0 past the items far behind
@b: lda it_i0
  cmp [items_p]
  bcs @go
  asl
  sta t0
  asl
  adc t0
  inc a
  inc a
  tay
  lda [items_p],y
  clc
  adc #40
  sec
  sbc c_x+1
  bpl @go
  inc it_i0
  bra @b
@go: ldx it_i0
  txa
  asl
  sta t0
  asl
  adc t0
  inc a
  inc a
  tay
@i: txa
  cmp [items_p]
  bcc :+
  rts
: lda [items_p],y
  sec
  sbc c_x+1
  cmp #14
  bmi :+
  rts                        ; the rest are further on
: cmp #.loword(-13)
  bmi @n
  lda it_got,x
  and #$FF
  bne @n
  iny
  iny
  lda [items_p],y
  dey
  dey
  sec
  sbc t2
  cmp #.loword(-33)
  bmi @n
  cmp #4
  bpl @n
  ; got it
  A8
  lda #1
  sta it_got,x
  A16
  phx
  phy
  lda [items_p],y
  sta ig_x
  iny
  iny
  lda [items_p],y
  sta ig_y
  dey
  dey
  iny
  iny
  iny
  iny
  lda [items_p],y
  and #$FF
  jsr ItemGet
  ply
  plx
@n: inx
  iny
  iny
  iny
  iny
  iny
  iny
  bra @i
; A = kind: 0 ticket, 1 battery, 2 candy (500), 3 apple (1000)
ItemGet:
  .a16
  cmp #0
  bne @nt
  inc tickets
  lda f:tk_ct                ; (a ticket within 50 frames of the last climbs the chain: Chip.sfx('tk' + tchain))
  beq :+
  lda f:tk_ch
  inc a
  cmp #12
  bcc :++
  lda #11
  bra :++
: lda #0
: sta f:tk_ch
  clc
  adc #SFX_TK0
  jsl SndSfx
  lda #50
  sta f:tk_ct
  ldy #62                    ; (every ticket a ride can take: Chip.sfx('tier'))
  lda [hdr],y
  beq :+
  cmp tickets
  bne :+
  SFX SFX_TIER
: lda #3
  sta t0
  lda #SC_S
  bra @sp
@nt: cmp #1
  bne @pts
  lda bat
  clc
  adc #35*256
  cmp #BAT_FULL
  bcc @b
  lda #BAT_FULL
@b: sta bat
  lda #1                     ; (a lesson's goal 'bat')
  sta f:tut_bat
  SFX SFX_BATTERY
  lda ig_y
  sec
  sbc #8
  tay
  ldx ig_x
  lda #PK_POWER
  jsr PopAdd
  lda #10
  sta t0
  lda #SC_H
  bra @sp
@pts: pha
  SFX SFX_ITEM
  pla
  ldy #$1000
  cmp #2
  bne :+
  ldy #$0500
: lda #PK_NUMG
  sta sp_k
  lda ig_y
  sec
  sbc #10
  sta t0
  tya
  ldy t0
  ldx ig_x
  jsr AddScoreAt
  lda #10
  sta t0
  lda #SC_M
@sp: ldx ig_x
  ldy ig_y
  jmp Sparks
.segment "BSS"
ig_x: .res 2
ig_y: .res 2
.segment "CODE"

; Die: A = why (die)
Die:
  .a16
.ifdef NODIE
  rts                        ; (a test build: no misses)
.endif
  pha
  lda f:dbg_inv              ; (the debug mode's no misses)
  beq :+
  pla
  rts
: pla
  sta why
  lda f:tut_on               ; (a lesson: nothing spoils an OK; the song runs on)
  beq :+
  lda f:tut_ok
  beq :++
  rts
: jsl SndStop
:
  lda why                    ; (die: Chip.sfx(why === 'fall' ? 'fall' : 'scream'))
  cmp #WHY_FALL
  bne :+
  SFX SFX_FALL
  bra :++
: SFX SFX_SCREAM
: lda #M_DYING
  sta mode
  stz mt
  stz lit
  inc miss
  lda #.loword(-896)         ; −3.5
  sta d_vy
  rts

; ---- a miss (stepDying): the cart is thrown up and tumbles; 150 frames, then the last checkpoint or the end ----
StepDying:
  .a16
  lda why
  cmp #WHY_FALL
  beq @w
  lda c_x                    ; x += 1.2
  clc
  adc #307
  sta c_x
  bcc :+
  inc c_x+2
: lda d_vy                   ; y += vy (8.8 → 10.6), vy += 0.18
  jsr Asr2
  clc
  adc c_y
  sta c_y
  lda d_vy
  clc
  adc #46
  sta d_vy
@w: lda f:tut_on              ; (a lesson: no jingle, the lesson again after 100: tut.s)
  beq :+
  ldx #0
@tg: inc g_t,x
  inx
  inx
  cpx #MAXG*2
  bne @tg
  jsl TutDyingL
  rts
: lda mt                     ; (stepDying: at 30 the miss jingle)
  cmp #30
  bne :+
  MUS MUS_MISS
: ldx #0                     ; the ghosts' clocks run on
@g: inc g_t,x
  inx
  inx
  cpx #MAXG*2
  bne @g
  lda lives                  ; the last miss: CONTINUE?'s or GAME OVER's set-up in its last frames
  cmp #1
  bne :+
  jsl ScPrep
:   lda mt
  cmp #150
  bcc @d
  dec lives
  bne :+
  lda cont                   ; CONTINUE? (scene 0), or with none left GAME OVER (scene 1; scene.s)
  beq @over
  jsl SndStop
  lda #0
  jsl SceneStart
  rts
@over:
  MUS MUS_OVER
  lda #1
  jsl SceneStart
  rts
: jsl ScreenOff
  jsr SpawnAt
  lda #M_INTRO
  sta mode
  lda #60
  sta mt
  jsl StageScrollNow
  lda stage
  asl
  ora #1
  jsl CardStart              ; the card again (TRY AGAIN!), from its frame 60
  MUS MUS_AGAIN              ; (the start jingle's ending alone: it ends inside the READY)
  jsl ScreenOn
@d: rts

; ---- the station (stepClear): the cart rolls on through the gate; the tally (tally.s) ----
StepClear:
  .a16
  lda f:tut_on
  beq :+
  jsl TutClearL
  rts
: stz in_bits
  stz in_new
  jsl CartStep
  jsl CamStep
  jmp TallyStep

StepOver:
  .a16
  rts

; ---- the scenes (scene.s): CONTINUE? (stepContinue): YES → lives 3, score 0, the last checkpoint; NO → GAME OVER;
; GAME OVER (stepOver's end): the game again (after this frame: the main loop's M_OVER at 300) ----
StepCont:
  .a16
  jsl SceneStep
  lda f:sc_exit
  bne :+
  rts
: cmp #1
  beq @yes
  cmp #2
  bne @end
  MUS MUS_OVER               ; (gameOver)
  lda #1
  jsl SceneStart
  rts
@end:
  lda #M_OVER
  sta mode
  lda #300
  sta mt
  rts
@yes:
  SFX SFX_COIN
  MUS MUS_AGAIN              ; (the start jingle's ending alone: it ends inside the READY)
  lda #0
  sta f:sc_on
  dec cont
  lda #3
  sta lives
  stz score
  stz score+2
  lda #$0000
  sta next_life
  lda #$0005
  sta next_life+2
  jsl BossSnapL              ; (the boss as it was: the browser's spawnAt keeps it, its hit points and its fall)
  ; the scene took tiles, slots and colours: the stage again, as it was (the checkpoint, the items got)
  jsl ScreenOff
  lda stage
  jsl StageLoad
  jsl LampsInit
  jsl SprLoad
  jsl GhostLoad
  jsl ThingsLoad
  jsl BossLoad
  jsl BossKeepL
  jsl HudInit
  jsr SpawnAt
  lda #M_INTRO
  sta mode
  lda #60
  sta mt
  jsl StageScrollNow
  jsl ObjBackup
  lda stage
  asl
  ora #1
  jsl CardStart
  jsl ScreenOn
  rts
