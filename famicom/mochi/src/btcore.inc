; PETTANTAN! (Famicom) — the between scenes' player (src/between.s), assembled once into each bank that holds a phase's
; frames (the frames and their metasprites are read where they are: 16 KB banks 4, 9 and 3 each carry a copy).
; A frame (tools/between.js emit()): ops to $00
;   $01 L C <L bytes>   VRAM writes in vbuf's own form ([len|$80 down, hi, lo, data]...), C their vblank time
;   $02 w b             CHR window w = bank CHR_BT + b (0-3 R0-R3, 4-5 R2-R3 below the split, 6-9 R4-R7)
;   $03 i v             palette entry i = v
;   $04 v               scroll y
;   $05 v               the name table on show (0 / 1)
;   $06 v               the split at line v (0: none): R0-R3 from irq_bank from line v (set in the hblank above it)
;   $07 n / $08 n       a sound effect / a song (0 stops)
;   $1s/$2s p x y       sprite slot s: picture p at x (9 bits: $2s adds 256; x is +64), y (213.. negative)
;   $3s/$4s x y         slot s moves      $5s p   slot s's picture      $6s   slot s off
.proc pframe
  lda bw_sp
  sta ptr2
  lda bw_sp+1
  sta ptr2+1
@op:
  ldy #0
  lda (ptr2),y
  bne :+
  jmp @end
: iny
  cmp #$10
  bcc :+
  jmp @spr
: cmp #1
  bne @n2
  ; VRAM writes: onto the queue (the stream counted their time)
  lda (ptr2),y
  sta t0
  iny
  lda (ptr2),y
  clc
  adc vb_cost
  sta vb_cost
  iny
  ldx vb_len
: lda (ptr2),y
  sta vbuf,x
  inx
  iny
  dec t0
  bne :-
  stx vb_len
  lda #0
  sta vbuf,x
  jmp @adv
@n2:
  cmp #2
  bne @n3
  lda (ptr2),y
  tax
  iny
  lda (ptr2),y
  iny
  clc
  adc #CHR_BT
  cpx #4
  bcs :++
  sta chr_bank,x
  cpx #2
  bcs :+
  sta irq_bank,x
: jmp @adv
: cpx #6
  bcs :+
  sta irq_bank-2,x
  jmp @adv
: sta chr_bank-2,x
  jmp @adv
@n3:
  cmp #3
  bne @n4
  lda (ptr2),y
  tax
  iny
  lda (ptr2),y
  iny
  bit bw_dir              ; (GAME OVER without a continue: no plaque, its palette stays black)
  bpl :+
  cpx #4
  bcs :+
  cpx #0
  beq :+
  lda #$0f
: sta pal_buf,x
  lda #1
  sta pal_dirty
  jmp @adv
@n4:
  cmp #4
  bne @n5
  lda (ptr2),y
  iny
  sta scroll_y
  jmp @adv
@n5:
  cmp #5
  bne @n6
  lda ppu_ctrl
  and #$fe
  ora (ptr2),y
  iny
  sta ppu_ctrl
  jmp @adv
@n6:
  cmp #6
  bne @n7
  lda (ptr2),y
  iny
  cmp #0
  bne :+
  sta irq_on
  jmp @adv
: clc                     ; (a line early: the IRQ's R2-R3 writes land in the hblank above line v, core.s irq)
  adc #IRQ_LEAD-1
  eor #$ff
  clc
  adc #1
  sta irq_latch
  lda #1
  sta irq_on
  jmp @adv
@n7:
  tax                     ; 7 a sound, 8 a song
  lda (ptr2),y
  iny
  bit bw_ff
  bmi @adv
  sty bw_ys
  cpx #7
  bne :+
  jsr sfx
  jmp @snd
: tax
  bne :+
  jsr mus_stop
  jmp @snd
: txa
  jsr mus_play
@snd:
  ldy bw_ys
  jmp @adv
@spr:                     ; a sprite slot's change
  pha
  and #15
  tax
  pla
  lsr
  lsr
  lsr
  lsr
  cmp #6
  bne :+
  lda #$ff
  sta bw_op,x
  jmp @adv
: cmp #5
  bne :+
  lda (ptr2),y
  iny
  sta bw_op,x
  jmp @adv
: cmp #3
  bcs @mv
  pha
  lda (ptr2),y
  iny
  sta bw_op,x
  pla
  sec
  sbc #2                  ; 1 → 3 (x < 256), 2 → 4
  clc
  adc #4
@mv:
  and #1                  ; 3: x9 0, 4: x9 1
  eor #1
  sta bw_oxh,x
  lda (ptr2),y
  iny
  sta bw_ox,x
  lda (ptr2),y
  iny
  sta bw_oy,x
@adv:
  tya
  clc
  adc ptr2
  sta ptr2
  bcc :+
  inc ptr2+1
: jmp @op
@end:
  inc ptr2
  bne :+
  inc ptr2+1
: lda ptr2
  sta bw_sp
  lda ptr2+1
  sta bw_sp+1
  bit bw_ff
  bmi @r
  jmp poam
@r:
  rts
.endproc

; oam: the slots' pictures into OAM (slot order: the first ones keep their place on a crowded line)
.proc poam
  lda #0
  sta oam_i
  ldx #0
@slot:
  stx t2
  lda bw_op,x
  bpl :+
  jmp @next
: bit bw_dir              ; (no plaque: no seconds either)
  bpl :+
  cpx #0
  bne :+
  jmp @next
: tay
  lda bw_plo
  sta ptr
  lda bw_plo+1
  sta ptr+1
  lda (ptr),y
  pha
  lda bw_phi
  sta ptr
  lda bw_phi+1
  sta ptr+1
  lda (ptr),y
  sta ptr+1
  pla
  sta ptr
  ; the origin: x - 64 (9 bits), y (213.. negative)
  lda bw_ox,x
  sec
  sbc #64
  sta t3
  lda bw_oxh,x
  sbc #0
  sta t4                  ; x: t4:t3 (signed)
  lda bw_oy,x
  sta t5
  ldy #0
  cmp #213
  bcc :+
  dey
: sty t6                  ; y: t6:t5
  ldy #0
  lda (ptr),y
  sta t7                  ; parts
  iny
@part:
  ; y + dy
  lda (ptr),y
  sta t8
  clc
  adc t5
  sta t9
  lda t8
  and #$80
  beq :+
  lda #$ff
: adc t6
  bne @skip4              ; (off the top or the bottom)
  lda t9
  beq @skip4
  cmp #240
  bcs @skip4
  ; x + dx
  iny
  iny
  iny
  lda (ptr),y
  sta t8
  clc
  adc t3
  sta t10
  lda t8
  and #$80
  beq :+
  lda #$ff
: adc t4
  bne @skip1
  ldx oam_i
  lda t9
  sec
  sbc #1
  sta oam,x
  lda t10
  sta oam+3,x
  dey
  dey
  lda (ptr),y
  sta oam+1,x
  iny
  lda (ptr),y
  sta oam+2,x
  iny
  iny
  txa
  clc
  adc #4
  sta oam_i
  beq @full
  jmp @nx
@skip4:
  iny
  iny
  iny
@skip1:
  iny
@nx:
  dec t7
  bne @part
@next:
  ldx t2
  inx
  cpx #16
  beq :+
  jmp @slot
: jmp oam_clear_rest
@full:
  rts
.endproc

; start: a phase's frames at (A lo, X hi), its pictures' tables at bw_plo/bw_phi (set by the caller); every slot off
.proc pstart
  sta bw_sp
  stx bw_sp+1
  ldx #15
  lda #$ff
: sta bw_op,x
  dex
  bpl :-
  lda #0
  sta bw_t
  sta bw_t+1
  rts
.endproc

; overlay: [L, C, L bytes of vbuf entries] at (A lo, X hi) onto the queue
.proc poverlay
  sta ptr
  stx ptr+1
  ldy #0
  lda (ptr),y
  beq @r
  sta t0
  iny
  lda (ptr),y
  clc
  adc vb_cost
  sta vb_cost
  iny
  ldx vb_len
: lda (ptr),y
  sta vbuf,x
  inx
  iny
  dec t0
  bne :-
  stx vb_len
  lda #0
  sta vbuf,x
@r:
  rts
.endproc

; tick: one more frame (bw_t); C set when it reaches X:A
.proc ptick
  sta t0
  stx t1
  inc bw_t
  bne :+
  inc bw_t+1
: lda bw_t
  cmp t0
  lda bw_t+1
  sbc t1
  rts
.endproc
