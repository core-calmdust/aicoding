; PETTANTAN! (Famicom) — sound: the music and effects of the arcade version on the 2A03 + VRC6.
; The notes, instruments and effects are compiled from the browser version's own sources (tools/build-music.js), and the
; driver (driver.s) plays them the way bitbox/js/chip-worklet.js does: FamiTracker-style volume / arpeggio / pitch / duty
; sequences with release points, gates, vibrato, per-frame ticks with a tempo accumulator for HURRY!.
; Channels: P1 lead · P2 accompaniment · triangle bass · noise + DPCM drums · VRC6 pulse 1 echo/harmony · VRC6 pulse 2
; counter-line/pad · VRC6 saw. Effects take VRC6 pulse 1 (their pulse A), VRC6 pulse 2 (pulse B) and the noise, so the
; lead, the chords and the bass never drop out under them.
; The main thread only leaves requests (song, effect queue, pause, tempo); the NMI runs the driver from the music bank.
SFX_JUMP   = 1
SFX_LAND   = 2
SFX_SPRING = 3
SFX_CLIMB  = 4
SFX_ONEUP  = 5
SFX_TICK   = 6
SFX_BONK   = 7
SFX_FAN    = 8
SFX_ITEM   = 9
SFX_DOOR   = 10
SFX_WARN   = 11
SFX_MOON   = 12
SFX_KICK   = 13
SFX_STUN   = 14
SFX_THROW  = 15
SFX_DIE    = 16
SFX_MOVE   = 17
SFX_SELECT = 18
SFX_COIN   = 19
SFX_DANGO0 = 20         ; .. 31
SFX_PAUSE  = 32
SFX_STAMP  = 33         ; a seal slammed down (the card, PAID!, the paw on the contract)
SFX_BEAD   = 34         ; the soroban's beads (the bonus counted off)
SFX_SCROLL = 35         ; the card unrolled / rolled up
SFX_FLICK  = 36         ; CONTINUE?: Kurobane flicks a bill (src/between.s)
SFX_PAID   = 37         ; PAID! lands
SFX_BURN   = 38         ; the bills burn
SFX_FLUTTER = 39        ; the avalanche's paper
SFX_LAUGH  = 40         ; the King's HA HA HA
SFX_SLAM   = 41         ; the seal slams GAME OVER
MUS_TITLE  = 1
MUS_START  = 2
MUS_ST1    = 3
MUS_SHRINE = 4
MUS_ST2    = 5
MUS_ST3    = 6
MUS_PALACE = 7
MUS_MISS   = 8
MUS_CLEAR  = 9
MUS_OVER   = 10
MUS_BONUS  = 11
MUS_ENTRY  = 12
MUS_ALLCLEAR = 13
MUS_LOGO   = 14         ; the BITBOX sound logo (src/boot.s)
MUS_OP1    = 15         ; the opening's song, a 4-bar phrase a panel (MUS_OP1 + panel: tools/build-music.js op1..op4)
MUS_TEMPO_UP = 1
MUSB0      = 10         ; the first music bank (16 KB banks 10-12)

.include "gen/music.inc"

.segment "ZEROPAGE"
snd_p:     .res 2       ; stream read pointer (NMI only)
snd_q:     .res 2       ; sequence pointer
snd_q2:    .res 2
snd_dt:    .res 2       ; the song's delay table
snd_a:     .res 1
snd_b:     .res 1
snd_c:     .res 1
snd_d:     .res 1
snd_r:     .res 1
snd_ol:    .res 1
snd_oh:    .res 1
snd_vib:   .res 1
snd_fr:    .res 1
snd_i:     .res 1

.segment "BSS"
NV = 11                 ; voices/streams: 0 P1, 1 P2, 2 T, 3 N, 4 D, 5 V1, 6 V2, 7 S, 8-10 effects (A, B, noise)
v_on:   .res NV
v_rel:  .res NV
v_inst: .res NV
v_gate: .res NV
v_vol:  .res NV
v_vibd: .res NV
v_vibs: .res NV
v_vibp: .res NV
v_iv:   .res NV
v_ia:   .res NV
v_ip:   .res NV
v_id:   .res NV
v_pal:  .res NV
v_pah:  .res NV
v_note: .res NV
v_out:  .res NV
v_duty: .res NV
v_perl: .res NV
v_perh: .res NV
v_mode: .res NV
v_st:   .res NV         ; settled sequences (1 volume, 2 arpeggio, 4 duty, 8 pitch: no envelope or vibrato)
v_av:   .res NV         ; the settled arpeggio
v_new:  .res NV         ; a note from silence: the 2A03 pulse restarts its phase
s_act:  .res NV
s_pl:   .res NV
s_ph:   .res NV
s_cl:   .res NV
s_ch:   .res NV
s_dl:   .res NV
s_dh:   .res NV
s_g:    .res NV
s_fol:  .res NV
s_inst: .res NV
s_vol:  .res NV
s_vd:   .res NV
s_vs:   .res NV
sx_busy: .res 3
sx_pri:  .res 3
snd_song:  .res 1       ; the song playing (0 none)
snd_bank:  .res 1
snd_new:   .res 1       ; the driver starts snd_song
snd_mon:   .res 1       ; music sequencer running
snd_pause: .res 1
snd_mm:    .res 1       ; $FF, or 0 while paused (music voices silent)
snd_tf:    .res 1       ; tempo: extra ticks × 256 per frame (HURRY! = 1.15)
snd_acc:   .res 1
snd_dmc:   .res 1       ; a DPCM sample to start (+1)
snd_rsong: .res 1       ; requests from the main thread
snd_rn:    .res 1
snd_rs:    .res 1
snd_qh:    .res 1
snd_qt:    .res 1
snd_qu:    .res 4
sh_4003:   .res 1
sh_4007:   .res 1
sh_400b:   .res 1
snd_pz:    .res 1       ; DMC stopped for the pause
snd_sx:    .res 1

.segment "FIXED"
.include "gen/dpcm.inc"
MUS_INDEX

snd_init:
  lda #$0F
  sta APUSTATUS
  lda #$30
  sta $4000
  sta $4004
  sta $400C
  lda #$80
  sta $4008
  lda #$08
  sta $4001
  sta $4005
  lda #64
  sta $4011
  lda #0
  sta VRC_FREQ
  sta VRC_P1
  sta VRC_P2
  sta VRC_SAW
  sta snd_song
  sta snd_new
  sta snd_mon
  sta snd_pause
  sta snd_tf
  sta snd_acc
  sta snd_dmc
  sta snd_rn
  sta snd_rs
  sta snd_qh
  sta snd_qt
  sta snd_pz
  sta sx_busy
  sta sx_busy+1
  sta sx_busy+2
  ldx #NV-1
: sta v_on,x
  sta v_out,x
  sta s_act,x
  dex
  bpl :-
  lda #$FF
  sta snd_mm
  sta sh_4003
  sta sh_4007
  sta sh_400b
  lda #MUSB0
  sta snd_bank
  rts

; ---- requests (main thread) ----
mus_play:                 ; A = MUS_*
  sta snd_rsong
  inc snd_rn
  lda #0
  sta snd_pause
  sta snd_tf              ; a new song starts at its own tempo
  rts
mus_stop:
  lda #0
  beq mus_play
mus_pause:
  lda #1
  sta snd_pause
  rts
mus_resume:
  lda #0
  sta snd_pause
  rts
mus_tempo:                ; A = MUS_TEMPO_UP: 1.15× (the HURRY!), 0: normal
  beq :+
  lda #38
: sta snd_tf
  rts
sfx:                      ; A = SFX_*
  stx snd_sx
  ldx snd_qh
  sta snd_qu,x
  inx
  txa
  and #3
  sta snd_qh
  ldx snd_sx
  rts

; ---- the NMI's part ----
snd_tick:
  lda snd_rn
  cmp snd_rs
  beq @same
  sta snd_rs
  ldx snd_rsong
  stx snd_song
  lda mus_bank,x
  beq :+
  sta snd_bank
: lda #1
  sta snd_new
@same:
  lda snd_bank
  sta VRC_PRG8            ; (the bank8 shadow stays the main thread's: the NMI puts it back)
  jmp $8000
