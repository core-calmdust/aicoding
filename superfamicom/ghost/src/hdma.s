; GHOST TRAIN (SFC) — HDMA: per-line scroll of the sky/far (BG3) and mid (BG2) bands, the layers shown on the HUD
; lines, the backdrop colour per line (the sky's bands), and the flashlight's window and light colour.
; Tables are built by the game in the set it is not showing (hd_set) and handed over by NMI.

HD_BG3 = 1
HD_HUD = 2                ; the bottom HUD row's colours (was BG2's scroll: one value a frame, set at NMI)
HD_TM = 3
HD_BACK = 4
HD_WIN = 5
HD_COL = 6
HD_WIN2 = 7


; channel setup (once): modes and target registers
HdmaInit:
  AI16
  A8
  lda #$03                  ; BG3 scroll: HOFS, HOFS, VOFS, VOFS
  sta $4310
  lda #<BG3HOFS
  sta $4311
  lda #$03                  ; CGADD, CGADD, CGDATA, CGDATA
  sta $4320
  lda #<CGADD
  sta $4321
  lda #$00                  ; TM
  sta $4330
  lda #<TM
  sta $4331
  lda #$43                  ; backdrop: CGADD, CGADD, CGDATA, CGDATA, indirect (the stage's GRAD; its bank at load)
  sta $4340
  lda #<CGADD
  sta $4341
  lda #$01                  ; window 1 left, right
  sta $4350
  lda #<WH0
  sta $4351
  lda #$02                  ; COLDATA twice
  sta $4360
  lda #<COLDATA
  sta $4361
  lda #$01                  ; window 2 left, right (lets the HUD's sprites through on the HUD lines)
  sta $4370
  lda #<WH2
  sta $4371
  lda #^hd_bg3
  sta $4314
  sta $4324
  sta $4334
  sta $4344
  sta $4354
  sta $4364
  sta $4374
  A16
  rtl

; NMI: point the channels at the set just built and enable them
HdmaSwap:
  .a8
  .i16
  A16
  lda hd_show
  clc
  adc #.loword(hd_bg3)
  sta $4312
  lda hd_show
  clc
  adc #.loword(hd_bg2)
  sta $4322
  lda hd_show
  clc
  adc #.loword(hd_tm)
  sta $4332
  lda hd_show
  clc
  adc #.loword(hd_back)
  sta $4342
  lda hd_show
  clc
  adc #.loword(hd_win)
  sta $4352
  lda hd_show
  clc
  adc #.loword(hd_col)
  sta $4362
  lda hd_show
  clc
  adc #.loword(hd_win2)
  sta $4372
  A8
  lda #$01                    ; channel 5: the flashlight's window (the tally: the colour math per line)
  sta $4350
  lda #<WH0
  sta $4351
  lda f:dk_wo                 ; (the dark's sprite window over: the play's back, not over the story's)
  beq :+
  lda #0
  sta f:dk_wo
  lda f:st_on
  bne :+
  lda #$2F
  sta WOBJSEL
: lda hd6_show                ; channel 6: the flashlight's colour, or BG2's scroll (a stage card's caption, the tally)
  bne :+
  jmp @c6
: cmp #3
  bne :+
  lda #$2B                    ; (3: a dark stage: sprites hidden inside window 2 (beam.s DkWin: the far ghosts, the
  sta WOBJSEL                 ; HUD's lines but their own) less window 1 (the holes; the lives, the ticket), from
  sta f:dk_wo                 ; its own table
  A16
  lda hd_show
  clc
  adc #.loword(hd_win2)+$200   ; (beam.s DK_W2)
  sta $4372
  A8
  lda #$03                    ; (3: a dark stage's colour math per line, CGADSUB ×2 and COLDATA ×2: beam.s DarkFix)
  sta $4360
  lda #<CGADSUB
  sta $4361
  jmp @on
: lda #$03
  sta $4360
  lda #<BG2HOFS
  sta $4361
  lda hd6_show
  cmp #2
  beq @tl
  lda #$E0
  sta COLDATA
  jmp @on
@tl: lda tl_cd                ; the tally's dim colour; window 1 shut (channel 5 writes CGWSEL / CGADSUB)
  sta COLDATA
  lda tl_cd+1
  sta COLDATA
  lda tl_cd+2
  sta COLDATA
  lda #$03
  sta $4350
  lda #<CGWSEL
  sta $4351
  lda #$FF
  sta WH0
  stz WH1
  lda #$43                    ; channel 6 indirect: the mid's scroll from tl_mid, the overlay's from its runs
  sta $4360
  lda #$7E
  sta $4367
  A16                         ; channels 2, 5, 6 (and 0, at the NMI's end) on the tally's own tables
  lda sh_bg2h
  sta tl_mid
  lda sh_bg2v
  sta tl_mid+2
  lda tl_hn
  sta tl_hs
  clc
  adc #.loword(tl_hb)+$300
  sta $4322
  sec
  sbc #$100
  sta $4352
  sbc #$100
  sta $4362
  A8
  lda #^tl_hb
  sta $4324
  sta $4354
  sta $4364
  bra @on
@c6: lda #$02
  sta $4360
  lda #<COLDATA
  sta $4361
  ; THUNDERHEAD's bolt (game.js S.flash): the whole screen lit, the fixed colour added everywhere (flash × 3), the
  ; flashlight's per-line colour off meanwhile
  lda th_fla
  beq @nf
  stz CGWSEL
  asl
  adc th_fla
  ora #$E0
  sta COLDATA
  lda #1
  sta th_fla+1
  lda hdma_on
  and #$BF
  sta HDMAEN
  rts
@nf: lda th_fla+1
  beq @on
  stz th_fla+1
  lda #$10
  sta CGWSEL
@on: lda f:PS_ON               ; the pause (pause.s PsHdma)
  beq @o2
  jsl PsHdma
  rts
@o2: lda hdma_on
  sta HDMAEN
  rts
