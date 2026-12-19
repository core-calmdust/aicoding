; PETTANTAN! (Famicom) — the fixed bank: reset, NMI, bank switching, VRAM queue, pads, random numbers
.segment "FIXED"
IRQ_LIST = $40          ; irq_on: 0 none, 1 one split (irq_latch, irq_bank), $80 the play screen's bands, IRQ_LIST
                        ; a list of splits (bd_lat, bd_hi, bd_y, bd_x, bd_lo, bd_r2, bd_r3: the mode select coming in)

reset:
  sei
  cld
  ldx #$40
  stx JOY2              ; no APU frame IRQ
  ldx #$ff
  txs
  inx
  stx PPUCTRL
  stx PPUMASK
  stx $4010             ; no DMC IRQ
  stx VRC_IRQC
  lda #$A0
  sta VRC_CTRL          ; PRG RAM on, 1 KB CHR banks, vertical mirroring
  bit PPUSTATUS
@vb1:
  bit PPUSTATUS
  bpl @vb1
  ; clear RAM
  txa
@clr:
  sta $000,x
  sta $100,x
  sta $300,x
  sta $400,x
  sta $500,x
  sta $600,x
  sta $700,x
  inx
  bne @clr
  ; clear the work RAM in the cartridge ($6400-$7DFF; the save block above it is kept)
  lda #$64
  sta ptr+1
  lda #0
  sta ptr
  tay
@clrw:
  sta (ptr),y
  iny
  bne @clrw
  inc ptr+1
  ldx ptr+1
  cpx #$7E
  bne @clrw
  lda #$ff
  ldx #0
@clro:
  sta oam,x
  inx
  bne @clro
@vb2:
  bit PPUSTATUS
  bpl @vb2
  lda #0
  jsr set_bank8
  lda #29
  jsr set_bankC         ; DPCM samples live at $C000
  ldx #7
@chr:
  txa
  sta chr_bank,x
  dex
  bpl @chr
  lda #$12
  sta rng0
  lda #$34
  sta rng1
  lda #$56
  sta rng2
  lda #$78
  sta rng3
  lda #%10100000        ; NMI on, 8x16 sprites, BG $0000, sprites $1000 (8x16 ignores this bit)
  sta ppu_ctrl
  sta PPUCTRL
  jsr snd_init
  jmp main

; ---------------- banks ----------------
set_bank8:              ; A = 16 KB bank
  sta bank8
  sta VRC_PRG8
  rts
set_bankC:              ; A = 8 KB piece
  sta bankC
  sta VRC_PRGC
  rts
; jsr to far_ptr in bank A, back to the caller's bank afterwards (A/X/Y pass through to the routine; result in A kept)
farcall:
  tay
  lda bank8
  pha
  tya
  jsr set_bank8
  jsr @go
  sta t11
  pla
  jsr set_bank8
  lda t11
  rts
@go:
  jmp (far_ptr)

; ---------------- frame sync ----------------
wait_nmi:               ; hand the frame to the NMI and wait for it
  lda #1
  sta nmi_ready
@w:
  lda nmi_ready
  bne @w
  rts

ppu_off:                ; finish the frame, then rendering off (for big VRAM loads)
  lda #0
  sta ppu_mask
  jsr wait_nmi
  lda #0
  sta PPUMASK
  lda #0
  sta nmi_mode
  rts
ppu_on:                 ; rendering back on from the next NMI
  lda #%00011110
  sta ppu_mask
  lda #$80
  sta nmi_mode
  jmp wait_nmi

nmi:
  pha
  ; the splits: arm the scanline IRQ at a fixed time after the NMI
  lda irq_on
  beq @irq0
  bmi @bands
  cmp #IRQ_LIST
  beq @list
  lda irq_latch           ; (pictures, bonus) one split: the lower part's CHR banks
  sta VRC_IRQL
  lda #%00000010          ; scanline mode, enabled
  sta VRC_IRQC
  bne @irq1
@bands:                   ; (play) the bands: one IRQ per band, the counter reloads by itself (bands.s)
  lda ppu_mask            ; not while the main thread loads VRAM (rendering off): the IRQ moves the PPU address
  and #$18
  beq @irq0
  lda bd_lat
  sta VRC_IRQL
  lda #%00000011          ; scanline mode, enabled, stays enabled when acknowledged
  sta VRC_IRQC
  lda bd_lat+1            ; the reload at the first IRQ
  sta VRC_IRQL
  lda #0
  sta bd_i
  beq @irq1
@list:                    ; (the mode select coming in) a list of splits, each its own scroll and R2-R3 (sl_* below)
  lda ppu_mask            ; (the IRQ's last write lands where the bands' does: armed 4 cycles later, 4 fewer there)
  and #$18
  beq @irq0
  lda bd_lat
  sta VRC_IRQL
  lda #%00000011
  sta VRC_IRQC
  lda bd_lat+1
  sta VRC_IRQL
  lda #0
  sta bd_i
  beq @irq1
@irq0:
  sta VRC_IRQC
@irq1:
  txa
  pha
  tya
  pha
  lda nmi_ready
  bne @ready
  jmp @late
@ready:
  lda #0
  sta OAMADDR
  lda #>oam
  sta OAMDMA
  ; palette (a full queue first: the palette goes next frame)
  lda pal_dirty
  beq @nopal
  lda vb_cost
  cmp #VB_COST - PAL_COST + 1
  bcs @nopal
  lda #$3f
  sta PPUADDR
  lda #0
  sta PPUADDR
  ldx #0
@pal:
  lda pal_buf,x
  sta PPUDATA
  inx
  cpx #32
  bne @pal
  lda #0
  sta pal_dirty
@nopal:
  jsr vb_write
  lda #0
  sta vbuf
  sta vb_len
  sta vb_cost
  ; CHR banks
  lda chr_bank+0
  sta VRC_R0
  lda chr_bank+1
  sta VRC_R1
  lda chr_bank+2
  sta VRC_R2
  lda chr_bank+3
  sta VRC_R3
  lda chr_bank+4
  sta VRC_R4
  lda chr_bank+5
  sta VRC_R5
  lda chr_bank+6
  sta VRC_R6
  lda chr_bank+7
  sta VRC_R7
  lda ppu_ctrl
  sta PPUCTRL
  lda scroll_x
  sta PPUSCROLL
  lda scroll_y
  sta PPUSCROLL
  lda ppu_mask
  sta PPUMASK
  ; mirroring: horizontal on the play screen (its bands reach into the second nametable), vertical elsewhere
  lda irq_on
  and #$80
  lsr
  lsr
  lsr
  lsr
  lsr
  ora #$A0
  sta VRC_CTRL
  lda #0
  sta nmi_ready
@late:
  lda chr_bank+3          ; (a late frame too: the HUD's R3 back from the play field's)
  sta VRC_R3
  bit irq_on              ; a lesson of the tutorial: its caption's glyph banks above the first split (the IRQ puts
  bpl @nocap              ; the play field's back; the HUD's rows only show tile 0, blank in both)
  lda g_tut
  beq @nocap
  lda cap_bk
  sta VRC_R0
  lda cap_bk+1
  sta VRC_R1
  lda cap_bk+2
  sta VRC_R2
@nocap:
  cli                     ; the band splits may come while the sound runs
  inc frame
  ; music and sound effects run every frame, late frames too
  lda bank8
  pha
  jsr snd_tick
nmi_snd_done:
  pla
  sta VRC_PRG8          ; back to whatever the main thread had (its shadow is still bank8)
  pla
  tay
  pla
  tax
  pla
  rti
irq:
  pha
  bit irq_on
  bpl @banks
  ; a band: v to the band's first NT row; the last write lands in the hblank above the band (bands.s)
  txa
  pha
  lda chr_bank+0          ; the play field's R0-R2 (a lesson's caption band above the first split has its own; the
  sta VRC_R0              ; caption's last row is R3 tiles only, so this may land while that row's last line is drawn)
  lda chr_bank+1
  sta VRC_R1
  lda chr_bank+2
  sta VRC_R2
  ldx bd_i
  lda bd_hi,x
  sta PPUADDR
  lda scroll_y
  and #7                  ; (the shake: fine y)
  ora bd_y,x
  sta PPUSCROLL
  lda scroll_x
  sta PPUSCROLL
  lda bd_lat+2,x          ; the reload at the next IRQ
  sta VRC_IRQL
  inc bd_i
  lda bd_lo,x
  ldx #SPLIT_WAIT
: dex
  bne :-
  sta PPUADDR
  ldx play_r3             ; the play field's R3 below the HUD (the first split, row 3; the same bank at the others)
  stx VRC_R3
  sta VRC_IRQA            ; acknowledge (stays enabled)
  ; t back to the top of the screen (v keeps the band): a lag frame's NMI does not write the scroll
  lda ppu_ctrl
  sta PPUCTRL
  lda scroll_x
  sta PPUSCROLL
  lda scroll_y
  sta PPUSCROLL
  pla
  tax
  pla
  rti
@banks:                   ; the split: the lower part's CHR banks
  bvs @list
  jmp :+                  ; (3 cycles: the between scenes fire a line early and change only R2-R3, the R0-R1 writes
: lda irq_bank+0          ; the same banks again; this puts R2-R3 between the line's last BG fetch and the next line's)
  sta VRC_R0
  lda irq_bank+1
  sta VRC_R1
  lda irq_bank+2
  sta VRC_R2
  lda irq_bank+3
  sta VRC_R3
  sta VRC_IRQA            ; acknowledge
  lda #0
  sta VRC_IRQC
  pla
  rti
@list:                    ; a split of the list (IRQ_LIST): R2-R3, then v to the split's place (x, y, nametable); the
  txa                     ; last write in the hblank above its first line, as the bands'. The x goes in just before
  pha                     ; it, in the hblank too: fine x changes at once, and written mid-line it moved the rest of
  tya                     ; the line above (the bonus stage's rows sway sideways, bonus.s bn_list)
  pha
  ldx bd_i
  lda bd_r2,x
  sta VRC_R2
  lda bd_r3,x
  sta VRC_R3
  lda bd_hi,x
  sta PPUADDR
  lda bd_y,x
  sta PPUSCROLL
  ldy bd_x,x
  lda bd_lat+2,x
  sta VRC_IRQL
  inc bd_i
  lda bd_lo,x
  ldx #SPLIT_WAIT         ; (5 cycles fewer: the last write lands where it did)
: dex
  bne :-
  sty PPUSCROLL
  sta PPUADDR
  sta VRC_IRQA            ; acknowledge (stays enabled)
  ldx bd_i                ; the last split (x 0, as the frame's top): t back to the top of the screen for a lag frame
  lda bd_lat,x
  bne :++
  lda g_mode              ; the bonus stage's last split is its cushions': R0-R3 as the one split's (bonus.s)
  cmp #M_BONUS
  bne :+
  lda irq_bank+0
  sta VRC_R0
  lda irq_bank+1
  sta VRC_R1
  lda irq_bank+2
  sta VRC_R2
  lda irq_bank+3
  sta VRC_R3
: lda ppu_ctrl
  sta PPUCTRL
  lda scroll_x
  sta PPUSCROLL
  lda scroll_y
  sta PPUSCROLL
: pla
  tay
  pla
  tax
  pla
  rti

; ---------------- VRAM queue (main thread) ----------------
; vb_write: the queue to the PPU (NMI, or the main thread with rendering off)
vb_write:
  ; queued VRAM writes: [len (bit 7 = down the column), hi, lo, data...], 0 ends
  ldx #0
@vb:
  lda vbuf,x
  beq @vbdone
  tay
  lda ppu_ctrl
  and #%11111011
  cpy #$80
  bcc @across
  ora #%00000100
@across:
  sta PPUCTRL
  tya
  and #$7f
  tay
  lda vbuf+1,x
  sta PPUADDR
  lda vbuf+2,x
  sta PPUADDR
  inx
  inx
  inx
@vbb:
  lda vbuf,x
  sta PPUDATA
  inx
  dey
  bne @vbb
  jmp @vb
@vbdone:
  rts
vb_flush:               ; rendering off: write the queue now
  jsr vb_write
  lda #0
  sta vbuf
  sta vb_len
  sta vb_cost
  rts
; vb_open: start an entry of A bytes at PPU address ptr (Y = 0 across, $80 down); returns X = where to write data
vb_open:                ; (keeps t0-t9: only vb_t)
  sta vb_t
  ; rendering off: what is queued goes now; on: a full queue waits for the next frame
  lda nmi_mode
  bne @on
  lda vb_len
  beq @go
  tya
  pha
  jsr vb_flush
  pla
  tay
  jmp @go
@on:
  lda vb_cost
  clc
  adc vb_t
  adc #VB_ENTRY
  bcs :+
  cmp #VB_COST + 1
  bcc @go
:
  tya
  pha
  jsr wait_nmi
  pla
  tay
@go:
  tya
  ora vb_t
  ldx vb_len
  sta vbuf,x
  lda ptr+1
  sta vbuf+1,x
  lda ptr
  sta vbuf+2,x
  txa
  clc
  adc #3
  tax
  clc
  adc vb_t
  sta vb_len
  tay
  lda #0
  sta vbuf,y            ; keep it terminated
  lda vb_cost
  clc
  adc vb_t
  adc #VB_ENTRY
  sta vb_cost
  rts
; The queue is limited by the time vblank leaves for it, not by its bytes: NMI to its end is 2273 cycles, the
; NMI's fixed part (OAM DMA, the CHR banks, scroll) about 680; a byte takes 15 cycles to write, an entry's start
; about 52 (4 byte times). Counted so, VB_COST units fit with room to spare (a
; full queue of small entries used to run on into the picture and write tiles in the wrong places: the story's
; text, skipped with A, came out broken). A palette upload (~33 units) waits a frame when the queue is that full.
VB_COST = 100
VB_ENTRY = 4             ; an entry: its bytes + this (its start, ~52 cycles)
PAL_COST = 33
; vb_free: A = the queue's room (in byte times; an entry costs its bytes + 4)
vb_free:
  lda #VB_COST
  sec
  sbc vb_cost
  bcs @ok
  lda #0
@ok:
  rts

; ---------------- pads ----------------
read_pad:               ; DMC-safe: read until two reads agree
  lda pad
  sta pad_old
@again:
  jsr @read1
  lda t0
  sta t1
  jsr @read1
  lda t0
  cmp t1
  bne @again
  sta pad
  lda pad_old
  eor #$ff
  and pad
  sta pad_new
  rts
@read1:                   ; (unrolled: no counter; X = 0 after, as the loop left it)
  lda #1
  sta JOY1
  lda #0
  sta JOY1
.repeat 8
  lda JOY1
  and #3
  cmp #1
  rol t0
.endrepeat
  ldx #0
  rts

; ---------------- random (xorshift32) ----------------
rand:                   ; A = random byte
  lda rng3
  asl
  asl
  asl
  eor rng3
  sta rtmp0             ; t = x ^ (x << 11) folded onto bytes (cheap variant)
  lda rng0
  lsr
  eor rng0
  sta rtmp1
  lda rng1
  sta rng0
  lda rng2
  sta rng1
  lda rng3
  sta rng2
  lda rtmp1
  eor rtmp0
  eor rng2
  sta rng3
  rts

; ---------------- OAM ----------------
oam_clear:              ; hide every sprite
  lda #0
  sta oam_i
oam_clear_rest:         ; hide sprites from oam_i to the end (oam_i 0: all of them)
  ; into a straight run of stores, one a sprite (4 cycles each, was 16; こあ2 2026-12-14「2-4とかでちょっと処理落ち」).
  ; Leaves A = $FF, X = 0 and the flags as the loop did (C and V kept, Z set)
  php
  lda oam_i
  lsr
  lsr
  sta ocr_p
  asl
  adc ocr_p               ; (C clear: 2n < 128) 3n, the run's offset
  adc #<ocr_run
  sta ocr_p
  lda #>ocr_run
  adc #0
  sta ocr_p+1
  plp
  lda #$ff
  ldx #0
  jmp (ocr_p)
ocr_run:
.repeat 64, i
  sta oam+i*4
.endrepeat
  rts

.segment "VECTORS"
  .word nmi, reset, irq
