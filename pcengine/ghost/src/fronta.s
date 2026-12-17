; GHOST TRAIN (PC Engine): the screens outside the game (front.c), their routines in the same bank.
;   lzv    unpack tools/lzw.js data (rc2:3, mapped) into VRAM from word rc4:5
.section .rom_bank30,"ax",@progbits
.set fz_lz, om+240               ; (front.c: the wheel's unpacking left off: src, dst, words left)

; the VDC's write address (MAWR) rc4:5, then its data register
setw:
  lda #0
  sta vdc_ar
  st0 #0
  lda __rc4
  sta $0002
  lda __rc5
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  rts

; src += y
adv:
  tya
  clc
  adc __rc2
  sta __rc2
  bcc 1f
  inc __rc3
1: rts

; lzv: all of it. lzr: resumes one left off (fz_lz: src, dst, words left), at most A items, and keeps where it is
.global lzv
lzv:
  ldy #0
  lda (__rc2),y
  sta __rc6                      ; words left
  iny
  lda (__rc2),y
  sta __rc7
  iny
  jsr adv
  lda #0                         ; (no limit)
  sta __rc9
  jsr setw
  bra next
.global lzr
lzr:
  sta __rc9
  ldx #5
1: lda fz_lz,x
  sta __rc2,x
  dex
  bpl 1b
  jsr setw
  jsr next
  ldx #5
1: lda __rc2,x
  sta fz_lz,x
  dex
  bpl 1b
  rts
next:
  lda __rc6
  ora __rc7
  bne 1f
  rts
1: lda __rc9                     ; (the items allowed: 0 none counted)
  beq 1f
  dec __rc9
  bne 1f
  rts
1: ldy #0

  lda (__rc2),y
  iny
  cmp #$80
  bcs nolit
  ; ---- c + 1 words as they are ----
  inc a
  sta __rc8
  tax
2: lda (__rc2),y
  iny
  sta $0002
  lda (__rc2),y
  iny
  sta $0003
  dex
  bne 2b
  jsr adv
  bra count
nolit:
  cmp #$C0
  bcs match
  ; ---- one word (c & 0x3F) + 2 times ----
  and #$3F
  inc a
  inc a
  sta __rc8
  tax
  lda (__rc2),y
  sta __rc10
  iny
  lda (__rc2),y
  iny
  sta __rc11
  jsr adv
3: lda __rc10
  sta $0002
  lda __rc11
  sta $0003
  dex
  bne 3b
  bra count
match:
  ; ---- (c & 0x3F) + 2 words from d back ----
  and #$3F
  inc a
  inc a
  sta __rc8
  sec                            ; the read address: here - d
  lda __rc4
  sbc (__rc2),y
  sta __rc10
  iny
  lda __rc5
  sbc (__rc2),y
  sta __rc11
  iny
  jsr adv
  lda #1
  sta vdc_ar
  st0 #1
  lda __rc10
  sta $0002
  lda __rc11
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  ldx __rc8
4: lda $0002
  sta $0002
  lda $0003
  sta $0003
  dex
  bne 4b
count:                           ; here += n, left -= n
  lda __rc8
  clc
  adc __rc4
  sta __rc4
  bcc 5f
  inc __rc5
5: sec
  lda __rc6
  sbc __rc8
  sta __rc6
  bcs 6f
  dec __rc7
6: jmp next

; ---- the title's strip with the track over it (front.c), 41 × 2 tiles to VRAM from the write address set:
; A the strip's first column (0-79), X the track's (0-31), rc2:3 the track's tiles of this step (32 bytes a tile:
; planes 0/1 rows then plane 2 rows each with its row's mask (~ the track's pixels) where plane 3 would be), the
; strip's at 0x4000 (80 a row, its two rows one after the other).
;   lo = (strip & mask) | track, hi likewise; plane 3: strip & mask
.global tcomp
; tcomp: the strip's tiles of lines 200-215 with the track over them, 41 × 2 tiles to the VDC (its write address set).
;   A the strip's column (0-79; its tiles 32 bytes each at 0x4000, row 1 from 0x4A00; a byte a tile at 0x5400: whether
;   the strip has anything there), X the track's (0-31), rc2:3 the track's tiles of this shift (row 0; row 1 + 0x400; 32
;   bytes each: planes 0/1, then plane 2 with the row's mask in plane 3's place: 1 where the track is not)
tcomp:
  sta __rc8                      ; the strip's column
  stx __rc9                      ; the track's
  lda __rc2
  sta __rc14                     ; the track's row base
  lda __rc3
  sta __rc15
  stz __rc10                     ; the row (0, 1)
r0:
  ; the strip's tile: 0x4000 + row × 0xA00 + col × 32; its byte at 0x5400 + row × 80 + col
  lda __rc8
  stz __rc5
  asl
  asl
  asl
  rol __rc5
  asl
  rol __rc5
  asl
  rol __rc5
  sta __rc4
  lda __rc5
  ora #$40
  ldx __rc10
  beq 1f
  clc
  adc #$0A
1: sta __rc5
  lda __rc8
  ldx __rc10
  beq 1f
  clc
  adc #80
1: sta __rc2
  ; the track's tile: base + col × 32
  lda __rc9
  stz __rc7
  asl
  asl
  asl
  rol __rc7
  asl
  rol __rc7
  asl
  rol __rc7
  sta __rc6                      ; (the base's low byte is 0)
  lda __rc7
  clc
  adc __rc15
  sta __rc7
  lda #41
  sta __rc11                     ; the tiles left in the row
t0:
  ldx __rc2
  lda $5400,x
  beq blank
  jmp full
blank:
  ; nothing of the strip: the track's tile, plane 3 clear
  ldy #0
.rept 8
  lda (__rc6),y
  sta $0002
  iny
  lda (__rc6),y
  sta $0003
  iny
.endr
.rept 8
  lda (__rc6),y
  sta $0002
  stz $0003
  iny
  iny
.endr
  jmp tadv
full:
  ; (the row's mask is the byte after its plane 2: for the first half's bytes y at + 17 (even) or + 16 (odd), for the
  ; second's at + 1 (plane 2) or + 0 (plane 3))
  lda __rc6
  ora #17
  sta __rc12
  dec a
  sta __rc16
  lda __rc7
  sta __rc13
  sta __rc17
  ldy #0
.rept 8
  lda (__rc4),y
  and (__rc12),y
  ora (__rc6),y
  sta $0002
  iny
  lda (__rc4),y
  and (__rc16),y
  ora (__rc6),y
  sta $0003
  iny
.endr
  lda __rc6
  ora #1
  sta __rc12
.rept 8
  lda (__rc4),y
  and (__rc12),y
  ora (__rc6),y
  sta $0002
  iny
  lda (__rc4),y
  and (__rc6),y
  sta $0003
  iny
.endr
tadv:
  ; the strip's next (round 80)
  inc __rc2
  lda __rc4
  clc
  adc #32
  sta __rc4
  bcc 1f
  inc __rc5
1: inc __rc8
  lda __rc8
  cmp #80
  bne 2f
  stz __rc8
  lda __rc2
  sec
  sbc #80
  sta __rc2
  lda __rc5
  sec
  sbc #$0A
  sta __rc5
2: ; the track's next (round 32)
  inc __rc9
  lda __rc6
  clc
  adc #32
  sta __rc6
  bcc 3f
  inc __rc7
  lda __rc9
  and #31
  bne 3f
  stz __rc9
  lda __rc7
  sec
  sbc #4
  sta __rc7
3: dec __rc11
  beq 4f
  jmp t0
4: ; the second row: the strip's column back 41, the track's too, its row base + 0x400
  lda __rc10
  bne 9f
  inc __rc10
  lda __rc8
  sec
  sbc #41
  bcs 5f
  adc #80
5: sta __rc8
  lda __rc9
  sec
  sbc #41
  and #31
  sta __rc9
  lda __rc15
  clc
  adc #4
  sta __rc15
  jmp r0
9: rts
