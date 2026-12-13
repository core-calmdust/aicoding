; PETTANTAN! (Famicom) — the BITBOX boot logo: the maker's logo and sound logo before the title (こあ2 2026-12-13
; 「移植盤と含めた各ゲーム、bitboxロゴとサウンドロゴを起動時につけてください」), the arcade's bitbox/js/bootlogo.js frame by frame.
; tools/bootlogo.js worked every frame out ahead (src/gen/boot.inc): this plays its stream —
;   per frame: VRAM writes in vbuf's own format ([len, hi, lo, data...] ... 0: nametable cells, attribute bytes, palette
;   entries), then sprites ([metasprite | palette << 5, x - BOOT_XB, y - BOOT_YB] ... $FF; palette 4 = the metasprite's
;   own), which go into OAM front first.
; The tiles are CHR banks CHR_BOOT.. (BOOT_BANKS of them, windows 0..); BG and 8×8 sprites both read $0000.
; Song MUS_LOGO plays under it. A, B or START skips it after the first 6 frames. claude/mochi-famicom-spec.md §26.
.include "gen/boot.inc"
.segment "ZEROPAGE"
bt_p:      .res 2       ; the stream
bt_m:      .res 2       ; a metasprite
.segment "BSS"
bt_t:      .res 1       ; the frame
bt_n:      .res 1
bt_pal:    .res 1       ; the palette the metasprite is drawn in ($FF: its own)
bt_x:      .res 2       ; its place (16-bit: it may be off the screen)
bt_y:      .res 2
.segment "SCREENS"
boot_run:
  jsr scr_off
  ldx #0                  ; its banks in windows 0.. (BOOT_BANKS of them, side by side)
: txa
  clc
  adc #CHR_BOOT
  sta chr_bank,x
  inx
  cpx #BOOT_BANKS
  bne :-
  lda #%10000000          ; NMI on, 8x8 sprites, BG and sprites both from $0000
  sta ppu_ctrl
  bit PPUSTATUS           ; the nametable: tile 0 (black) everywhere, attributes 0
  lda #$20
  sta PPUADDR
  lda #0
  sta PPUADDR
  ldx #4
  ldy #0
: sta PPUDATA
  iny
  bne :-
  dex
  bne :-
  lda #$3F                ; the palette: black
  sta PPUADDR
  lda #0
  sta PPUADDR
  lda #$0F
  ldx #32
: sta PPUDATA
  dex
  bne :-
  lda #0
  sta scroll_x
  sta scroll_y
  sta bt_t
  lda #<boot_stream
  sta bt_p
  lda #>boot_stream
  sta bt_p+1
  jsr scr_on
  lda #MUS_LOGO
  jsr mus_play
@frame:
  jsr read_pad
  lda bt_t
  cmp #6
  bcc :+
  lda pad_new
  and #BTN_A | BTN_B | BTN_ST
  beq :+
  jmp @done
: ldx #0                  ; this frame's VRAM writes into the queue (at most 159 bytes: Y never wraps)
  ldy #0
@ve:
  lda (bt_p),y
  beq @vend
  and #$7F
  clc
  adc #3
  sta bt_n
@vb:
  lda (bt_p),y
  sta vbuf,x
  inx
  iny
  dec bt_n
  bne @vb
  beq @ve
@vend:
  sta vbuf,x
  stx vb_len
  iny
  jsr bt_adv
  lda #0                  ; its sprites
  sta oam_i
@se:
  ldy #0
  lda (bt_p),y
  cmp #$FF
  beq @send
  pha
  and #$1F
  tax
  lda boot_ms_lo,x
  sta bt_m
  lda boot_ms_hi,x
  sta bt_m+1
  pla
  lsr
  lsr
  lsr
  lsr
  lsr
  cmp #4
  bcc :+
  lda #$FF
: sta bt_pal
  iny
  lda (bt_p),y            ; x = BOOT_XB + dx
  ldx #<BOOT_XB
  jsr bt_add
  sta bt_x
  stx bt_x+1
  iny
  lda (bt_p),y            ; y = BOOT_YB + dy
  ldx #<BOOT_YB
  jsr bt_add
  sta bt_y
  stx bt_y+1
  iny
  jsr bt_adv
  jsr bt_put
  jmp @se
@send:
  iny
  jsr bt_adv
  jsr oam_clear_rest
  inc bt_t
  jsr wait_nmi
  lda bt_t
  cmp #BOOT_END
  bcs @done
  jmp @frame
@done:
  lda #%10100000          ; the game's own: 8x16 sprites from $1000
  sta ppu_ctrl
  ldx #7
: txa
  sta chr_bank,x
  dex
  bpl :-
  jmp oam_clear

; A (signed) + X (0-255) -> A low, X high
bt_add:
  sta t0
  stx t1
  ldx #0
  lda t0
  bpl :+
  dex
: clc
  adc t1
  bcc :+
  inx
: rts
; bt_p += Y
bt_adv:
  tya
  clc
  adc bt_p
  sta bt_p
  bcc :+
  inc bt_p+1
: rts
; the metasprite bt_m at bt_x, bt_y into OAM: [n, (dy, tile, attr, dx) × n]; sprites off the screen are left out
bt_put:
  ldy #0
  lda (bt_m),y
  sta bt_n
  iny
@s:
  lda (bt_m),y            ; y
  ldx bt_y
  jsr bt_add
  sta t2
  txa
  clc
  adc bt_y+1
  bne @skip               ; (above or below the screen)
  lda t2
  cmp #239
  bcs @skip
  iny
  iny
  iny
  lda (bt_m),y            ; x
  ldx bt_x
  jsr bt_add
  sta t3
  txa
  clc
  adc bt_x+1
  bne @skip3
  dey
  dey
  ldx oam_i
  lda t2
  sec
  sbc #1
  sta oam,x               ; (OAM's Y is the line above the sprite)
  lda (bt_m),y            ; tile
  sta oam+1,x
  iny
  lda (bt_m),y            ; attributes: the metasprite's, or its mirroring with the palette asked for
  ldx bt_pal
  bmi :+
  and #$FC
  ora bt_pal
: ldx oam_i
  sta oam+2,x
  lda t3
  sta oam+3,x
  inx
  inx
  inx
  inx
  stx oam_i
  iny
  iny
  bne @next
@skip:
  iny
  iny
  iny
@skip3:
  iny
@next:
  dec bt_n
  bne @s
  rts
