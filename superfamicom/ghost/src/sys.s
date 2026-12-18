; GHOST TRAIN (SFC) — start-up, NMI, uploads, pad, random numbers

EmptyVec: rti
IrqVec: rti

Reset:
  sei
  clc
  xce
  jml FastReset
FastReset:
  AI16
  ldx #$1FFF
  txs
  lda #$0000
  tcd
  A8
  lda #$80
  pha
  plb
  lda #$01
  sta MEMSEL                ; 3.58 MHz ROM
  lda #$8F
  sta INIDISP               ; forced blank
  stz NMITIMEN
  stz HDMAEN
  ; clear the PPU registers $2101-$2133
  ldx #$2101
@pr: stz $00,x
  inx
  cpx #$2134
  bne @pr
  stz BG1HOFS
  stz BG1HOFS
  ; clear WRAM $0000-$1DFF and $7E2000-$7FFFFF with DMA from a zero byte
  A16
  lda #$0000
  sta f:$7E0000
  A8
  stz WMADDL
  stz WMADDM
  stz WMADDH
  lda #$08                  ; fixed source, to $2180
  sta DMAP0
  lda #<WMDATA
  sta BBAD0
  ldx #.loword(Zero)
  stx A1T0L
  lda #^Zero
  sta A1B0
  ldx #$1E00
  stx DAS0L
  lda #1
  sta MDMAEN
  ldx #$2000
  stx WMADDL
  stz WMADDH
  ldx #$E000
  stx DAS0L
  ldx #.loword(Zero)
  stx A1T0L
  lda #1
  sta MDMAEN
  lda #1
  sta WMADDH
  ldx #0
  stx WMADDL
  stx DAS0L                 ; 0 = 64 KB
  ldx #.loword(Zero)
  stx A1T0L
  lda #1
  sta MDMAEN
  ; clear VRAM (64 KB) and CGRAM, hide all sprites
  lda #$80
  sta VMAIN
  ldx #0
  stx VMADDL
  lda #$09                  ; fixed source, 2 registers
  sta DMAP0
  lda #<VMDATAL
  sta BBAD0
  ldx #.loword(Zero)
  stx A1T0L
  lda #^Zero
  sta A1B0
  ldx #0
  stx DAS0L
  lda #1
  sta MDMAEN
  stz CGADD
  lda #$08
  sta DMAP0
  lda #<CGDATA
  sta BBAD0
  ldx #512
  stx DAS0L
  lda #1
  sta MDMAEN
  AI16
  jsl OamClear
  jsl OamUpload
  ; the sound CPU and the game
  jsl SndBoot
  lda #$1234
  sta rng
  lda #$5678
  sta rng+2
  jsl SramCheck              ; the scores kept (menu.s), hi_score NORMAL's best
.ifdef ENTRY_TEST
  lda #$3450                 ; (a test build: the name entry after a game of 123450)
  sta score
  lda #$0012
  sta score+2
  jml AfterGame
.endif
.ifdef TUT_TEST
  jml TutStart               ; (a test build: the tutorial from lesson TUT_TEST + 1)
.endif
.ifdef STAGE_TEST
  jml GameStart
.else
  jml BootLogo               ; the BITBOX logo, then the title (boot.s, story.s)
.endif

Zero: .word 0

; ---- frame sync ----
; NMI on, wait for the next NMI (the frame's uploads are done), then read the pad.
WaitFrame:
  AI16
.ifdef VPROF
  A8                          ; (a test build: the line the frame's work ended on, a ring of 256 at $7FF000)
  lda $2137
  lda $213D
  xba
  lda $213D
  and #1
  xba
  A16
  pha
  lda mt
  and #$FF
  asl
  tax
  pla
  sta f:$7FF000,x
.endif
  lda hd_set
  sta hd_show
  lda hd6_want
  sta hd6_show
  lda #1
  sta frame_ready
  lda nmi_count
@w: jsl SndPump               ; (the sound CPU's asks go out while the frame waits)
  cmp nmi_count
  beq @w
  lda hd_set
  eor #HDMA_SZ
  sta hd_set
  ; the pad (auto-read finished by now: NMI runs it at the start of vblank and it takes ~3 lines)
  A8
@j: lda HVBJOY
  and #1
  bne @j
  A16
  lda JOY1L
  sta pad
  eor pad_old
  and pad
  sta pad_new
  lda pad
  sta pad_old
  jsl DbgHook                ; (SELECT + R anywhere: debug.s)
  stz vq_n
  stz vq_bytes
  stz cb_n
  stz cg_n
  rtl

; turn the screen on (with NMI and the pad) after a load done in forced blank
ScreenOn:
  A8
  lda #$81
  sta NMITIMEN
  A16
  lda #$0F
  sta sh_inidisp
  rtl
; forced blank now (for big loads), NMI keeps running but uploads nothing
ScreenOff:
  A8
  lda #$80
  sta INIDISP
  sta sh_inidisp
  stz HDMAEN
  A16
  stz hdma_on
  rtl

NmiVec:
  jml NmiFast
NmiFast:
  AI16
  pha
  phx
  phy
  phb
  phd
  lda #$0000
  tcd
  A8
  lda #$80
  pha
  plb
  lda RDNMI
  A16
  ; the top HUD's colours first (HDMA rewrites CGRAM 25-30 for the bottom row every frame, so they are put back every
  ; frame; first, because a CGRAM DMA still running when the frame starts would be broken by the HDMA's CGADD writes)
  A8
  lda hdma_on
  and #1 << HD_HUD
  beq :+
  lda #24
  sta CGADD
  lda #<CGDATA
  sta BBAD0
  stz DMAP0
  ldx #.loword(hud_cols)
  stx A1T0L
  lda #^hud_cols
  sta A1B0
  ldx #16
  stx DAS0L
  lda #1
  sta MDMAEN
: A16
  lda frame_ready
  beq @skip
  stz frame_ready
  jsr NmiUploads
@skip:
  ; the tally's channel 0 (BG2's map and tiles per line) shares its registers with the DMAs above: set it back
  A8
  lda hd6_show
  cmp #2
  bne :+
  lda #$04
  sta DMAP0
  lda #<BG2SC
  sta BBAD0
  lda #^tl_hb
  sta A1B0
  A16
  lda tl_hs
  clc
  adc #.loword(tl_hb)
  sta A1T0L
: A8                         ; the pause's channel 0 (pause.s)
  lda f:PS_ON
  beq :+
  jsl PsNmi
: A16
  inc nmi_count
  AI16
  pld
  plb
  ply
  plx
  pla
  rti

; in vblank: OAM, the VRAM queue, palettes, scroll, HDMA, brightness
NmiUploads:
  VMARK 20
  A8
  lda #$80
  sta INIDISP
  ; the HDMA tables first: they must be set before line 0 however long the uploads take
  jsr HdmaSwap
  ; palettes next: a CGRAM DMA still running when the frame starts would be broken by the HDMA's CGADD writes
  lda #<CGDATA
  sta BBAD0
  lda #$00
  sta DMAP0
  ldy #0
@cg: cpy cg_n
  bcs @cgd
  A16
  tya
  asl
  tax
  A8
  lda cg_start,x
  sta CGADD
  A16
  lda cg_src,x
  sta A1T0L
  lda cg_len,x
  sta DAS0L
  A8
  lda cg_bank,x
  sta A1B0
  lda #1
  sta MDMAEN
  iny
  bra @cg
@cgd:
  ; OAM
  stz OAMADDL
  stz OAMADDH
  lda #$00
  sta DMAP0
  lda #<OAMDATA
  sta BBAD0
  ldx #.loword(oam)
  stx A1T0L
  stz A1B0
  ldx #544
  stx DAS0L
  lda #1
  sta MDMAEN
  VMARK 21
  ; VRAM queue (the direct page on the DMA registers: an entry is about a quarter of a line of CPU besides its bytes)
  lda #<VMDATAL
  sta BBAD0
  lda #$01
  sta DMAP0
  A16
  lda vq_n
  asl
  sta nmi_vqe
  ldx #0
  phd
  lda #$4300
  tcd
@vq: cpx a:nmi_vqe            ; (absolute: D is on the DMA registers)
  bcs @vqd
  lda vq_addr,x
  sta VMADDL
  lda vq_src,x
  sta $02                    ; A1T0
  lda vq_len,x
  sta $05                    ; DAS0
  A8
  lda vq_bank,x
  sta $04                    ; A1B0
  lda vq_mode,x
  sta VMAIN
  lda #1
  sta MDMAEN
  A16
  inx
  inx
  bra @vq
@vqd:
  pld
  A8
  VMARK 23
  jsl SceneNmi               ; (CONTINUE?: BG2's map read back)
  ; BG1 and BG2 scroll (BG3's comes from HDMA)
  lda sh_bg2h
  sta BG2HOFS
  lda sh_bg2h+1
  sta BG2HOFS
  lda sh_bg2v
  sta BG2VOFS
  lda sh_bg2v+1
  sta BG2VOFS
  lda sh_bg1h
  sta BG1HOFS
  lda sh_bg1h+1
  sta BG1HOFS
  lda sh_bg1v
  sta BG1VOFS
  lda sh_bg1v+1
  sta BG1VOFS
  lda sh_inidisp
  sta INIDISP
  VMARK 15
  A8
  rts

; ---- VRAM queue ----
; VqPush: A = vram word address, X = source (low 16), Y = length (bytes); t7 = source bank, t6 = VMAIN mode
VqPush:
  AI16
  phx
  pha
  lda vq_n
  asl
  tax
  pla
  sta vq_addr,x
  pla
  sta vq_src,x
  tya
  sta vq_len,x
  clc
  adc vq_bytes
  sta vq_bytes
  lda t7
  sta vq_bank,x
  lda t6
  sta vq_mode,x
  inc vq_n
  rtl
; CgPush: A = first colour (0-255), X = source low, Y = bytes, t7 = bank
CgPush:
  AI16
  phx
  pha
  lda cg_n
  asl
  tax
  pla
  sta cg_start,x
  pla
  sta cg_src,x
  tya
  sta cg_len,x
  lda t7
  sta cg_bank,x
  inc cg_n
  rtl

; ---- DMA now (forced blank only) ----
; DmaVram: A = vram word address, X = source low, Y = bytes, t7 = bank
DmaVram:
  AI16
  sta VMADDL
  stx A1T0L
  sty DAS0L
  A8
  lda #$80
  sta VMAIN
  lda #$01
  sta DMAP0
  lda #<VMDATAL
  sta BBAD0
  lda t7
  sta A1B0
  lda #1
  sta MDMAEN
  A16
  rtl
; VramZero: A = vram word address, Y = bytes: zeros (fixed source)
VramZero:
  AI16
  sta VMADDL
  sty DAS0L
  ldx #.loword(Zero)
  stx A1T0L
  A8
  lda #$80
  sta VMAIN
  lda #$09
  sta DMAP0
  lda #<VMDATAL
  sta BBAD0
  lda #^Zero
  sta A1B0
  lda #1
  sta MDMAEN
  A16
  rtl
; DmaCgram: A = first colour, X = source low, Y = bytes, t7 = bank
DmaCgram:
  AI16
  A8
  sta CGADD
  A16
  stx A1T0L
  sty DAS0L
  A8
  stz DMAP0
  lda #<CGDATA
  sta BBAD0
  lda t7
  sta A1B0
  lda #1
  sta MDMAEN
  A16
  rtl

; ---- sprites ----
OamClear:
  AI16
  ldx #0
  lda #$E080               ; x = 128, y = 224 (off screen)... y 240
@c: lda #$F000
  sta oam,x
  stz oam+2,x
  inx
  inx
  inx
  inx
  cpx #512
  bne @c
  lda #$5555               ; x high bit set = off screen, small size
@h: sta oam,x
  inx
  inx
  cpx #544
  bne @h
  stz oam_n
  rtl
OamUpload:
  AI16
  A8
  stz OAMADDL
  stz OAMADDH
  stz DMAP0
  lda #<OAMDATA
  sta BBAD0
  ldx #.loword(oam)
  stx A1T0L
  stz A1B0
  ldx #544
  stx DAS0L
  lda #1
  sta MDMAEN
  A16
  rtl

; ---- random (xorshift32, also S.seed in the browser game: the stream is our own) ----
Rand:
  AI16
  lda rng+2
  lsr
  lda rng
  ror
  eor rng+2
  sta rng+2
  ror
  eor rng
  sta rng
  eor rng+2
  sta rng+2
  lda rng
  rtl
