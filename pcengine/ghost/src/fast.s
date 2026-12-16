; GHOST TRAIN (PC Engine): the background streamer's inner loops. They live in RAM (.data: copied there at start)
; because they patch their own operands (the block transfer's source, the overlay rows' addresses).
;   tile_copy: 32 bytes from fx_src to the VDC data port (a scenery tile as it is)
;   tile_comp: the same tile with the track over it: (src & ~om[y]) | oN[y] for its 8 rows y = fx_y .. fx_y + 7
;              (plane 3: src | om[y]), then clears those overlay rows
;   tile_post: the tile with posts all down it: plane 0 (src & ~fx_pm) | fx_p0, planes 1-3 src | fx_pm
o2 = o0 + 256
.section .zp.bss,"aw",@nobits
.global fx_src, fx_y
fx_src: .zero 2
fx_y: .zero 1
fx_m: .zero 1
.global blk_src, blk_dst, blk_len
blk_src: .zero 2
blk_dst: .zero 2
blk_len: .zero 2
.global fx_pm, fx_p0
fx_pm: .zero 1
fx_p0: .zero 1
fx_t: .zero 1
fx_u: .zero 1
fx_v: .zero 1

.section .data.fast,"aw",@progbits
.global tile_copy
tile_copy:
  lda fx_src
  sta tc_op+1
  lda fx_src+1
  sta tc_op+2
tc_op:
  .byte 0xE3            ; tia src, $0002, 32
  .word 0
  .word 0x0002
  .word 32
  rts

; blk_len bytes from blk_src to blk_dst (a block transfer)
.global blk_copy
blk_copy:
  lda blk_src
  sta bk_op+1
  lda blk_src+1
  sta bk_op+2
  lda blk_dst
  sta bk_op+3
  lda blk_dst+1
  sta bk_op+4
  lda blk_len
  sta bk_op+5
  lda blk_len+1
  sta bk_op+6
bk_op:
  .byte 0x73            ; tii src, dst, len
  .word 0, 0, 0
  rts

; blk_len bytes from blk_src to the VDC data port (a block transfer, alternating $0002/$0003)
.global vdc_copy
vdc_copy:
  lda blk_src
  sta vc_op+1
  lda blk_src+1
  sta vc_op+2
  lda blk_len
  sta vc_op+5
  lda blk_len+1
  sta vc_op+6
vc_op:
  .byte 0xE3            ; tia src, $0002, len
  .word 0, 0x0002, 0
  rts

; patch helper: A = low byte of an array's address + fx_y (the arrays sit inside one page each, see proto.c)
.global tile_comp
tile_comp:
  lda #<om
  clc
  adc fx_y
  sta p_om1+1
  sta p_om2+1
  sta p_om3+1
  lda #>om
  adc #0
  sta p_om1+2
  sta p_om2+2
  sta p_om3+2
  lda #<o0
  clc
  adc fx_y
  sta p_o0+1
  sta p_c0+1
  lda #>o0
  adc #0
  sta p_o0+2
  sta p_c0+2
  lda #<o1
  clc
  adc fx_y
  sta p_o1+1
  sta p_c1+1
  lda #>o1
  adc #0
  sta p_o1+2
  sta p_c1+2
  lda #<o2
  clc
  adc fx_y
  sta p_o2+1
  sta p_c2+1
  lda #>o2
  adc #0
  sta p_o2+2
  sta p_c2+2
  lda #<om
  clc
  adc fx_y
  sta p_o3+1
  lda #>om
  adc #0
  sta p_o3+2
  ; planes 0 and 1, rows 0-7
  ldx #0
  ldy #0
1:
p_om1:
  lda $FFFF,x
  eor #$FF
  sta fx_m
  lda (fx_src),y
  and fx_m
p_o0:
  ora $FFFF,x
  sta $0002
  iny
  lda (fx_src),y
  and fx_m
p_o1:
  ora $FFFF,x
  sta $0003
  iny
  inx
  cpx #8
  bne 1b
  ; planes 2 and 3
  ldx #0
2:
p_om2:
  lda $FFFF,x
  eor #$FF
  sta fx_m
  lda (fx_src),y
  and fx_m
p_o2:
  ora $FFFF,x
  sta $0002
  iny
  lda (fx_src),y
p_o3:
  ora $FFFF,x           ; (plane 3: om)
  sta $0003
  iny
  inx
  cpx #8
  bne 2b
  ; clear the rows
  ldx #7
3:
p_om3:
  stz $FFFF,x
p_c0:
  stz $FFFF,x
p_c1:
  stz $FFFF,x
p_c2:
  stz $FFFF,x
  dex
  bpl 3b
  rts


; tile_cpost: tile_comp with posts all down the tile under the overlay: fx_pm (their pixels), fx_p0 (of them entry 15)
.global tile_cpost
tile_cpost:
  lda #<om
  clc
  adc fx_y
  sta q_om1+1
  sta q_om2+1
  sta q_om3+1
  lda #>om
  adc #0
  sta q_om1+2
  sta q_om2+2
  sta q_om3+2
  lda #<o0
  clc
  adc fx_y
  sta q_o0+1
  sta q_c0+1
  lda #>o0
  adc #0
  sta q_o0+2
  sta q_c0+2
  lda #<o1
  clc
  adc fx_y
  sta q_o1+1
  sta q_c1+1
  lda #>o1
  adc #0
  sta q_o1+2
  sta q_c1+2
  lda #<o2
  clc
  adc fx_y
  sta q_o2+1
  sta q_c2+1
  lda #>o2
  adc #0
  sta q_o2+2
  sta q_c2+2
  ldx #0
  ldy #0
1:
q_om1:
  lda $FFFF,x
  sta fx_t
  eor #$FF
  and fx_pm
  sta fx_u              ; the posts' pixels showing
  ora fx_t
  eor #$FF
  sta fx_m              ; ~(overlay | posts)
  lda fx_u
  and fx_p0
  sta fx_v
  lda (fx_src),y
  and fx_m
q_o0:
  ora $FFFF,x
  ora fx_v
  sta $0002
  iny
  lda (fx_src),y
  and fx_m
q_o1:
  ora $FFFF,x
  ora fx_u
  sta $0003
  iny
  inx
  cpx #8
  bne 1b
  ldx #0
2:
q_om2:
  lda $FFFF,x
  sta fx_t
  eor #$FF
  and fx_pm
  sta fx_u
  ora fx_t
  sta fx_v              ; overlay | posts
  eor #$FF
  sta fx_m
  lda (fx_src),y
  and fx_m
q_o2:
  ora $FFFF,x
  ora fx_u
  sta $0002
  iny
  lda (fx_src),y
  ora fx_v
  sta $0003
  iny
  inx
  cpx #8
  bne 2b
  ldx #7
3:
q_om3:
  stz $FFFF,x
q_c0:
  stz $FFFF,x
q_c1:
  stz $FFFF,x
q_c2:
  stz $FFFF,x
  dex
  bpl 3b
  rts


; tile_cover: tile_comp with posts all down the tile over the overlay (a later rail's posts): fx_pm, fx_p0
.global tile_cover
tile_cover:
  lda #<om
  clc
  adc fx_y
  sta r_om1+1
  sta r_om2+1
  sta r_om3+1
  lda #>om
  adc #0
  sta r_om1+2
  sta r_om2+2
  sta r_om3+2
  lda #<o0
  clc
  adc fx_y
  sta r_o0+1
  sta r_c0+1
  lda #>o0
  adc #0
  sta r_o0+2
  sta r_c0+2
  lda #<o1
  clc
  adc fx_y
  sta r_o1+1
  sta r_c1+1
  lda #>o1
  adc #0
  sta r_o1+2
  sta r_c1+2
  lda #<o2
  clc
  adc fx_y
  sta r_o2+1
  sta r_c2+1
  lda #>o2
  adc #0
  sta r_o2+2
  sta r_c2+2
  lda fx_pm
  eor #$FF
  sta fx_u              ; ~posts
  ldx #0
  ldy #0
1:
r_om1:
  lda $FFFF,x
  ora fx_pm
  eor #$FF
  sta fx_m              ; ~(overlay | posts)
  lda (fx_src),y
  and fx_m
  sta fx_t
r_o0:
  lda $FFFF,x
  and fx_u
  ora fx_t
  ora fx_p0
  sta $0002
  iny
  lda (fx_src),y
  and fx_m
  sta fx_t
r_o1:
  lda $FFFF,x
  and fx_u
  ora fx_t
  ora fx_pm
  sta $0003
  iny
  inx
  cpx #8
  bne 1b
  ldx #0
2:
r_om2:
  lda $FFFF,x
  ora fx_pm
  sta fx_v
  eor #$FF
  sta fx_m
  lda (fx_src),y
  and fx_m
  sta fx_t
r_o2:
  lda $FFFF,x
  and fx_u
  ora fx_t
  ora fx_pm
  sta $0002
  iny
  lda (fx_src),y
  ora fx_v
  sta $0003
  iny
  inx
  cpx #8
  bne 2b
  ldx #7
3:
r_om3:
  stz $FFFF,x
r_c0:
  stz $FFFF,x
r_c1:
  stz $FFFF,x
r_c2:
  stz $FFFF,x
  dex
  bpl 3b
  rts

.section .text.tile_post,"ax",@progbits
.global tile_post
tile_post:
  lda fx_pm
  eor #$FF
  sta fx_m
  ldy #0
1:
  lda (fx_src),y
  and fx_m
  ora fx_p0
  sta $0002
  iny
  lda (fx_src),y
  ora fx_pm
  sta $0003
  iny
  cpy #16
  bne 1b
2:
  lda (fx_src),y
  ora fx_pm
  sta $0002
  iny
  lda (fx_src),y
  ora fx_pm
  sta $0003
  iny
  cpy #32
  bne 2b
  rts
