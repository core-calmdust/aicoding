; PETTANTAN! (Famicom) — engine test mode: stage 1 grid with placeholder tiles, Pyon under control
.segment "FIXED"
test_pal:
  .byte $0F,$00,$10,$30, $0F,$1A,$2A,$30, $0F,$17,$27,$37, $0F,$12,$22,$32
  .byte $0F,$0F,$30,$25, $0F,$0F,$30,$16, $0F,$0F,$12,$21, $0F,$0F,$17,$28

main:
  ldx #31
@p:
  lda test_pal,x
  sta pal_buf,x
  dex
  bpl @p
  lda #1
  sta pal_dirty
  lda #0
  jsr load_stage_data
  ; nametable from the grid (rendering is off)
  lda #$20
  sta PPUADDR
  lda #0
  sta PPUADDR
  lda #<GRID
  sta ptr
  lda #>GRID
  sta ptr+1
  ldx #0
@row:
  ldy #0
@col:
  cpx #28
  bcs @blank
  lda (ptr),y
  jmp @w
@blank:
  lda #1
@w:
  sta PPUDATA
  iny
  cpy #32
  bne @col
  lda ptr
  clc
  adc #32
  sta ptr
  bcc :+
  inc ptr+1
: inx
  cpx #30
  bne @row
  lda #0
  ldx #64
@attr:
  sta PPUDATA
  dex
  bne @attr
  lda #0
  sta chr_bank+0
  lda #CHR_PY
  sta chr_bank+4
  lda #CHR_R5
  sta chr_bank+5
  lda #CHR_R6
  sta chr_bank+6
  lda #CHR_R7
  sta chr_bank+7
  ; Pyon at the start
  lda #0
  sta p_x
  sta p_y
  sta p_st
  sta p_vx
  sta p_vx+1
  sta p_vy
  sta p_vy+1
  lda start_x
  sta p_x+1
  lda start_y
  sta p_y+1
  lda #1
  sta p_face
  lda #$ff
  sta p_drop
  lda #0
  jsr set_bank8
  jsr ppu_on
@loop:
  jsr read_pad
  lda pad
  sta in_bits
  lda pad_new
  sta in_new
  jsr step_clouds
  jsr player_step
  lda #0
  sta oam_i
  ; Pyon: frame by state
  ldx #PYF_STAND
  lda p_st
  cmp #ST_AIR
  bne :+
  ldx #PYF_JUMP
  lda p_vy+1
  bmi :+
  ldx #PYF_FALL
: lda p_st
  cmp #ST_LAD
  bcc :+
  ldx #PYF_CLIMB0
: txa
  clc
  adc #CHR_PY
  sta chr_bank+4
  lda #<ms_py_stand
  sta ptr
  lda #>ms_py_stand
  sta ptr+1
  lda p_x+1
  sec
  sbc #8
  sta ms_x
  lda p_y+1
  sec
  sbc #16
  sta ms_y
  lda #0
  sbc #0
  sta ms_y+1
  lda #0
  sta ms_flip
  lda p_face
  bpl :+
  lda #$40
  sta ms_flip
: lda #$ff
  sta ms_pal
  lda #0
  sta ms_pri
  jsr draw_meta
  jsr oam_clear_rest
  jsr wait_nmi
  jmp @loop
