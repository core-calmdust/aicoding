; GHOST TRAIN (PC Engine): a scene frame's BAT runs in the world's rows (scene.c frame_work), a word a cell to the VDC:
; a scene tile (bit 15: palette 12 + bit 14, TB0 [low byte]), the sky, or the world's own cell again (its palette from
; the row's nibbles, + P or 2P for the sets B and C; its tile CBL / CBH [column] + the row's offset). scene.h.
; The parameters at slot_key + 220 (SCW): q (2), the runs left, c0, the BAT row of screen row 0, the world tile row of
; screen row 0 (less the world's top: a row below 0 is the sky), P, 2P. It stops at a run in the HUD's rows (q and the
; count left for scene.c).
; A run: its cell (screen row × 64 + column), n, then n words.
.section .rom_bank31,"ax",@progbits
.global scr_runs
scr_runs:
  lda __rc20                     ; (callee-saved: kept)
  pha
  lda __rc21
  pha
  ldx #7
1: lda slot_key+220,x
  sta __rc4,x
  dex
  bpl 1b
  ; __rc4:5 q  rc6 runs left  rc7 c0  rc8 BAT row 0  rc9 tile row 0  rc10 P  rc11 2P
  stz __rc16
  lda __rc10
  sta __rc17
  lda __rc11
  sta __rc18
r0:
  lda __rc6
  bne 1f
  jmp rq
1: ; the run's row and column
  ldy #1
  lda (__rc4),y
  sta __rc13
  lda (__rc4)
  sta __rc12
  asl
  rol __rc13
  asl
  rol __rc13                     ; rc13: the screen row
  lda __rc13
  cmp #2
  bcs 1f
  jmp rq                         ; (the HUD's rows: scene.c)
1: tay
  lda om-2,y                     ; the row's nibbles (om: ROWPL [row − 2], + 32: ROWPH)
  sta __rc14
  lda om+30,y
  sta __rc15
  tya
  clc
  adc __rc9
  sta __rc19                     ; the tile row (≥ 128: the sky)
  tya
  clc
  adc __rc8                      ; the BAT row
  stz __rc3
  lsr
  ror __rc3
  lsr
  ror __rc3
  sta __rc2                      ; rc2: high, rc3: low | the column
  lda __rc12
  and #63
  tax                            ; X: the screen column
  clc
  adc __rc7
  and #63
  sta __rc12                     ; the BAT column
  ora __rc3
  sta __rc3
  ldy #1
  lda (__rc4),y
  bpl 1f
  jmp dr                         ; a delta run
1: ldy #2
  lda (__rc4),y
  sta __rc13                     ; n
  lda #64
  sec
  sbc __rc12
  cmp __rc13
  bcc 1f
  lda __rc13
1: sta __rc20                    ; this stretch (to the BAT row's end)
  lda __rc13
  sec
  sbc __rc20
  sta __rc13                     ; the rest (from the BAT row's start)
  jsr setw
  ldy #3
c0:
  lda (__rc4),y                  ; the low byte: the set (the world) or the tile (a scene tile)
  sta __rc12
  iny
  lda (__rc4),y
  iny
  cmp #$80
  bcs c5                         ; a scene tile
  bit __rc19
  bpl cw
  lda #$FF                       ; the sky
  sta $0002
  stz $0003
  jmp c9
cw:
  ; the world's cell: its palette nibble (column X: byte X/2 of the row, the high nibble for an even column)
  phy
  txa
  lsr
  tay
  lda (__rc14),y
  bcs 1f
  lsr
  lsr
  lsr
  lsr
  bra 2f
1: and #15
2: cmp __rc10
  bcs 3f                         ; (not the world's: as it is)
  ldy __rc12
  adc __rc16,y                   ; (carry clear) + 0, P or 2P
3: asl
  asl
  asl
  asl
  sta __rc21
  lda om+128,x
  clc
  adc __rc19
  sta $0002
  lda om+168,x
  adc #0
  ora __rc21
  sta $0003
  ply
c9: inx
  dec __rc20
  bne c0
  lda __rc13                     ; (the rest: from the BAT row's start)
  beq c8
  sta __rc20
  stz __rc13
  lda __rc3
  and #$C0
  sta __rc3
  jsr setw
  bra c0
c8: tya                          ; the next run
  clc
  adc __rc4
  sta __rc4
  bcc 1f
  inc __rc5
1: dec __rc6
  jmp r0
c5: ; (A: the high byte) palette 12 + bit 6, TB0 [low byte]
  and #$40
  lsr
  lsr
  ora #$C0
  sta __rc21
  phy
  lda __rc12
  asl
  tay
  bcs 1f
  lda o0,y
  sta $0002
  lda o0+1,y
  bra 2f
1: lda o0+256,y
  sta $0002
  lda o0+257,y
2: ora __rc21
  sta $0003
  ply
  bra c9
dr: ; a delta run: n bytes (old set × 3 + new set), each cell's word read and its palette moved from set to set
  ; (a cell whose palette is not in its old set's range is the world's in a palette of its own: as it is)
  ldy #2
  lda (__rc4),y
  sta __rc13                     ; n
  bit __rc19
  bmi d8                         ; (the sky's row: as it is)
  lda #64
  sec
  sbc __rc12
  cmp __rc13
  bcc 1f
  lda __rc13
1: sta __rc20                    ; this stretch (to the BAT row's end)
  lda __rc13
  sec
  sbc __rc20
  sta __rc13                     ; the rest
  jsr setrw
  ldy #3
d0:
  lda (__rc4),y
  iny
  tax
  lda $0002
  sta $0002
  lda $0003
  sta __rc12
  sec
  sbc om+64,x
  cmp om+96
  bcs 1f
  adc om+80,x                    ; (carry clear)
  bra 2f
1: lda __rc12
2: sta $0003
  dec __rc20
  bne d0
  lda __rc13
  beq d9
  sta __rc20
  stz __rc13
  lda __rc3
  and #$C0
  sta __rc3
  jsr setrw
  bra d0
d8: lda __rc13                   ; (q past the run)
  clc
  adc #3
  tay
d9: jmp c8
rq: ; (back to scene.c: q and the runs left)
  lda __rc4
  sta slot_key+220
  lda __rc5
  sta slot_key+221
  lda __rc6
  sta slot_key+222
  pla
  sta __rc21
  pla
  sta __rc20
  rts
setrw: ; the VDC's read address too
  lda #1
  sta vdc_ar
  st0 #1
  lda __rc3
  sta $0002
  lda __rc2
  sta $0003
setw: ; the VDC's write address: rc3 low, rc2 high
  lda #0
  sta vdc_ar
  st0 #0
  lda __rc3
  sta $0002
  lda __rc2
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  rts

; ---- (tools/lzw.js data into VRAM: the scenes' sprite cells, as fronta.s lzv) rc2:3 the data (mapped), rc4:5 the word ----
sc_setw:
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
sc_adv:
  tya
  clc
  adc __rc2
  sta __rc2
  bcc 1f
  inc __rc3
1: rts
.global sc_lzv
sc_lzv:
  ldy #0
  lda (__rc2),y
  sta __rc6                      ; words left
  iny
  lda (__rc2),y
  sta __rc7
  iny
  jsr sc_adv
  jsr sc_setw
  bra sc_next
sc_next:
  lda __rc6
  ora __rc7
  bne 1f
  rts
1: ldy #0
  lda (__rc2),y
  iny
  cmp #$80
  bcs sc_nolit
  ; ---- c + 1 words as they are: a block transfer (fast.s vdc_copy) ----
  inc a
  sta __rc8
  jsr sc_adv                     ; (past the item's byte)
  lda __rc8
  asl a
  sta blk_len
  stz blk_len+1
  rol blk_len+1
  lda __rc2
  sta blk_src
  lda __rc3
  sta blk_src+1
  jsr vdc_copy
  clc
  lda __rc2
  adc blk_len
  sta __rc2
  lda __rc3
  adc blk_len+1
  sta __rc3
  bra sc_count
sc_nolit:
  cmp #$C0
  bcs sc_match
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
  jsr sc_adv
3: lda __rc10
  sta $0002
  lda __rc11
  sta $0003
  dex
  bne 3b
  bra sc_count
sc_match:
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
  jsr sc_adv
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
sc_count:                           ; here += n, left -= n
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
6: jmp sc_next
