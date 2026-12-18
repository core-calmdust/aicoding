; GHOST TRAIN (SFC) — the sound CPU: the upload of the driver and all its data (tools/sound.js → build/spc.bin, put in
; ROM by tools/pack.js as SPC_IMG, SPC_LEN bytes from SPC RAM $0200), and the commands to it (src/spc/driver.spc).
; The game asks with SndPlay / SndStop / SndSfx / SndPause (A: the number, from build/snd.inc); the asks wait in a
; queue of 8 and go out while WaitFrame waits for the next frame (SndPump), each when the driver has taken the last.

.segment "HIBSS"
SNDQ = 8
snd_q: .res SNDQ*2           ; type, argument
snd_qh: .res 1               ; next to send
snd_qt: .res 1               ; next free
snd_seq: .res 1              ; the last sequence number sent
lit_t: .res 2                ; frames lit (beam.s BatStep: the hum)
tk_ch: .res 2                ; the ticket chain (flow.s ItemGet: tk0 … tk11) and its frames left
tk_ct: .res 2

.segment "CODE1"

; the upload through the IPL ROM's loader (A8 X16 inside); about a second at power on
SndBoot:
  php
  AI16
  phb
  A8
  lda #$80
  pha
  plb
  ldx #$BBAA
@w0: cpx APUIO0
  bne @w0
  ldx #$0200
  stx APUIO2
  lda #1
  sta APUIO1
  lda #$CC
  sta APUIO0
@w1: cmp APUIO0
  bne @w1
  ldy #0
  ldx #0
@b1: lda f:SPC_IMG,x
  sta APUIO1
  tya
  sta APUIO0
@h1: cmp APUIO0
  bne @h1
  iny
  inx
.if SPC_LEN > $8000
  cpx #$8000
.else
  cpx #SPC_LEN
.endif
  bne @b1
.if SPC_LEN > $8000
  ldx #0
@b2: lda f:SPC_IMG+$10000,x
  sta APUIO1
  tya
  sta APUIO0
@h2: cmp APUIO0
  bne @h2
  iny
  inx
  cpx #SPC_LEN-$8000
  bne @b2
.endif
  ; go: run from $0200
  ldx #$0200
  stx APUIO2
  stz APUIO1
  tya
  clc
  adc #2
  sta APUIO0
  sta f:snd_seq
@w2: cmp APUIO0
  bne @w2
  lda #$5A                    ; the driver is up
@w3: cmp APUIO1
  bne @w3
  lda #0
  sta f:snd_qh
  sta f:snd_qt
  plb
  plp
  rtl

; ask: X the type, A the argument (any sizes in): onto the queue's tail
SndAsk:
  php
  AI8
  pha
  phx
  lda f:snd_qt
  inc a
  and #SNDQ-1
  cmp f:snd_qh
  beq @full                   ; (full: dropped)
  lda f:snd_qt
  asl a
  tax
  lda 1,s                     ; the type
  sta f:snd_q,x
  lda 2,s                     ; the argument
  sta f:snd_q+1,x
  lda f:snd_qt
  inc a
  and #SNDQ-1
  sta f:snd_qt
@full:
  plx
  pla
  plp
  rtl

; play song A
SndPlay:
  php
  AI16
  phx
  ldx #1
  jsl SndAsk
  plx
  plp
  rtl
; stop the song
SndStop:
  php
  AI16
  phx
  ldx #2
  jsl SndAsk
  plx
  plp
  rtl
; sound effect A
SndSfx:
  php
  AI16
  phx
  ldx #3
  jsl SndAsk
  plx
  plp
  rtl
; pause (A = 1) or go on (A = 0): the song holds, the effects play on
SndPause:
  php
  AI16
  phx
  ldx #4
  jsl SndAsk
  plx
  plp
  rtl
; stop the effects
SndStopSfx:
  php
  AI16
  phx
  ldx #5
  jsl SndAsk
  plx
  plp
  rtl

; send what waits, while the driver takes it (from WaitFrame's wait)
SndPump:
  php
  AI16
  pha
  phx
  AI8
@n: lda f:snd_qh
  cmp f:snd_qt
  beq @r
  lda APUIO0
  cmp APUIO0
  bne @r
  cmp f:snd_seq
  bne @r                      ; (the driver has not taken the last yet)
  lda f:snd_qh
  asl a
  tax
  lda f:snd_q,x
  sta APUIO1
  lda f:snd_q+1,x
  sta APUIO2
  lda f:snd_seq
  inc a
  sta f:snd_seq
  sta APUIO0
  lda f:snd_qh
  inc a
  and #SNDQ-1
  sta f:snd_qh
@r: AI16
  plx
  pla
  plp
  rtl

; play this stage's music (stages.js DEFS16 .music: st1 st1 st2 st3 st2 st4 st4 st3 st1 st2 st1 st4 st2 st5 st4 st5)
SndStage:
  php
  AI16
  phx
  ldx stage
  lda f:STAGE_MUS,x
  and #$FF
  jsl SndPlay
  plx
  plp
  rtl
STAGE_MUS: .byte MUS_ST1, MUS_ST1, MUS_ST2, MUS_ST3, MUS_ST2, MUS_ST4, MUS_ST4, MUS_ST3, MUS_ST1, MUS_ST2, MUS_ST1, MUS_ST4, MUS_ST2, MUS_ST5, MUS_ST4, MUS_ST5, MUS_ENDING   ; (16: the bonus stage, stages.js buildBonus)
  .byte MUS_ST1, MUS_ST1, MUS_ST1, MUS_ST1, MUS_ST1, MUS_ST1, MUS_ST1, MUS_ST1, MUS_ST1, MUS_ST1   ; (17-26: the lessons, buildTut)


; Chip.sfx('bosshit') on every sixth frame (S.frame % 6 === 0): the light on a boss
SndHit6:
  php
  AI16
  pha
  phx
  lda frame
  sta WRDIVL
  A8
  lda #6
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
  lda RDMPYL
  bne :+
  SFX SFX_BOSSHIT
: plx
  pla
  plp
  rtl

; SndIfMod: effect X when A % Y = 0 (A, Y < 256 × Y): S.t % 60 === 0 and the like. Keeps A, X, Y.
SndIfMod:
  php
  AI16
  pha
  phx
  phy
  sta WRDIVL
  tya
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
  lda RDMPYL
  bne :+
  txa
  jsl SndSfx
: ply
  plx
  pla
  plp
  rtl

; GamePause (the main loop: START in play): the picture dimmed and held, the song held, until START again. The frame
; shown stays as it is (no WaitFrame: its tables would swap with the last frame's)
GamePause:
  php
  AI16
  SFX SFX_PAUSE
  lda #1
  jsl SndPause
  jsl PauseShow              ; (the word PAUSE: pause.s; the picture dimmed by the colour math there, the word not)
  lda pad
  sta pad_old
@w: lda #1                    ; (NMI shows the same frame again, at this brightness)
  sta frame_ready
  lda nmi_count
@v: jsl SndPump
  cmp nmi_count
  beq @v
  A8
@j: lda HVBJOY
  and #1
  bne @j
  A16
  lda JOY1L
  tax
  eor pad_old
  and #PAD_START
  stx pad_old
  beq @w
  txa
  and #PAD_START
  beq @w                     ; (a release)
  lda #0
  jsl SndPause
  jsl PauseHide              ; (the lent tiles and OAM back, the brightness: one more NMI)
  lda pad_old                ; (START taken: not seen again as new)
  sta pad
  stz pad_new
  stz in_new
  plp
  rtl
