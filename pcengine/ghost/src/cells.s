; GHOST TRAIN (PC Engine): a column's tiles, rows cl_r .. cl_end - 1, to the VDC (its write address set already: the
; column's slots are consecutive tiles). Each world tile goes as it is (tile_copy), with the track's overlay over it
; (tile_comp), with posts all down it (tile_post), or both (merge_group, in C, lays the posts into the overlay first).
;   mcol: the column's map words (tile | palette << 12); cl_ovr0: the overlay's first row group;
;   gpm/gp0/gfull/gov: per overlay row group, the posts' pixels, their entry-15 pixels, 1 = the posts cover all 8 rows, 1 = an over-span in it
.section .zp.bss,"aw",@nobits
.global cl_r, cl_end, cl_ovr0, wt_bank, st_bank
wt_bank: .zero 1        ; the stage's first world-tile bank
st_bank: .zero 1        ; the tiles of map words with bit 11, from this bank + (hi & 7): the station's (tools/station.py)
                        ; or the set pieces' (tools/scenery.py), set by bg.c for the column
cl_r: .zero 1
.global job_rs, job_re, tk_cr
job_rs: .zero 1          ; (bg.c: a column job's rows job_rs .. job_re - 1; here for the RAM, which is full)
job_re: .zero 1
tk_cr: .zero 2           ; (signvram.c tk_clip: the ticket's right, from its left)
cl_end: .zero 1
cl_ovr0: .zero 1
cl_g: .zero 1
.global cl_sky
cl_sky: .zero 2         ; the column's bare-sky bits (bg.c bg_sky[slot]): a blank world tile with no track sets its row's
.text
.global cells
cells:
  lda cl_r
  cmp cl_end
  bcc 1f
  rts
1:
  ; the tile: bank wt_bank + (hi & 7) (bit 11: st_bank + (hi & 7)), address 0x8000 + lo · 32
  asl
  tax
  lda mcol+1,x
  bit #8
  bne 2f
  and #7
  clc
  adc wt_bank
  bra 1f
2:
  and #7
  clc
  adc st_bank
1:
  tam #16
  lda mcol,x
  stz fx_src+1
  asl
  rol fx_src+1
  asl
  rol fx_src+1
  asl
  rol fx_src+1
  asl
  rol fx_src+1
  asl
  rol fx_src+1
  sta fx_src
  lda fx_src+1
  ora #$80
  sta fx_src+1
  ; above the track's reach: as it is
  lda cl_r
  sec
  sbc cl_ovr0
  bcc 7f
  sta cl_g
  tax
  lda gpm,x
  bne 3f
  lda rowhit,x
  beq 7f
  ; the overlay only
  stz rowhit,x
  txa
  asl
  asl
  asl
  sta fx_y
  jsr tile_comp
  bra 9f
3:
  ; posts: all down the tile and nothing else
  sta fx_pm
  lda rowhit,x
  bne 4f
  lda gfull,x
  beq 4f
  lda gp0,x
  sta fx_p0
  jsr tile_post
  bra 9f
4:
  ; posts all down it (none over) and more: the posts under the overlay as the tile is made
  lda gfull,x
  beq 5f
  lda gp0,x
  sta fx_p0
  stz rowhit,x
  lda gov,x
  pha
  txa
  asl
  asl
  asl
  sta fx_y
  pla
  bne 6f
  jsr tile_cpost
  bra 9f
6:
  ; (an over-span: posts on one x grid, so the under ones there are the same pixels)
  jsr tile_cover
  bra 9f
5:
  ; posts and more: lay the posts in (under), then the overlay
  lda cl_g
  jsr merge_group
  ldx cl_g
  stz rowhit,x
  txa
  asl
  asl
  asl
  sta fx_y
  jsr tile_comp
  bra 9f
7:
  jsr tile_copy
  ; (the blank world tile, nothing over it: bare sky, which the flashlight lights with its own tiles)
  lda cl_r
  asl
  tax
  lda mcol,x
  bne 9f
  lda mcol+1,x
  and #$0F
  bne 9f
  lda cl_r
  and #7
  tax
  lda cl_r
  lsr
  lsr
  lsr
  tay
  lda (cl_sky),y
  ora SKYBIT,x
  sta (cl_sky),y
9:
  inc cl_r
  jmp cells

; the column's BAT entries, down the column (the VDC's write address and +64 step set already):
; (cl_base + r) | (mcol[r] & 0xF000) for r = 0 .. cl_end - 1
.global bat_col, cl_base
.section .zp.bss,"aw",@nobits
cl_base: .zero 2
.text
bat_col:
  lda cl_end
  sec
  sbc cl_r
  tay
  beq 3f
  lda cl_r
  asl
  tax
1:
  lda cl_base
  sta $0002
  lda mcol+1,x
  and #$F0
  ora cl_base+1
  sta $0003
  inc cl_base
  bne 2f
  inc cl_base+1
2:
  inx
  inx
  dey
  bne 1b
3:
  rts
