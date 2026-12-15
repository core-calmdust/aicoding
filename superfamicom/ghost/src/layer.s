; GHOST TRAIN (SFC) — background layers streamed by columns (claude/sfc-ghost-spec.md §3)
; A layer (LL) is a picture cut into 8×8 tiles in ROM (tools/layers.js): per column, the rows that hold a tile. Only the
; columns on screen have their tiles in VRAM: as a column comes on screen each of its tiles gets a VRAM slot (or shares
; the slot it already has: a count per slot) and is uploaded; as a column leaves, slots no longer used are freed.
; The BG map is 64 columns wide, a ring: column c is map column c & 63.
;
; source descriptor (ROM, 24-bit address):
;   +0 ncols  +2 nrows  +4 tiles (24-bit, starts a bank; 1024 4bpp / 2048 2bpp tiles a bank)  +8 attr bytes (24-bit)
;   +12 column pointers (24-bit, 3 bytes per column)  +16 ntiles
; column record: n, then n × (row, word: tile id | h flip <<14 | v flip <<15)
; attr byte per tile: the map entry's high byte without flips (palette <<2, priority <<5)

LL_N = 4
.segment "BSS"
ll_ncols: .res LL_N*2
ll_nrows: .res LL_N*2      ; rows written per column (from map row ll_row0)
ll_row0: .res LL_N*2       ; map row of source row 0
ll_cyc: .res LL_N*2        ; 1 = the picture repeats every ncols columns
ll_map: .res LL_N*2        ; VRAM word address of the 64×32 map
ll_char: .res LL_N*2       ; VRAM word address of the char base (slot 0)
ll_tw: .res LL_N*2         ; tile size in words (16 = 4bpp, 8 = 2bpp)
ll_tshift: .res LL_N*2     ; log2 tiles per bank (10 or 11)
ll_lut: .res LL_N*2        ; $7F bank offset of the tile id → slot table
ll_ref: .res LL_N*2        ; $7F bank offset of the per-slot counts (words, indexed by slot)
ll_s1: .res LL_N*2         ; the free-slot stacks (× 2) a new slot comes from: s1, then s2 when s1 is empty
ll_s2: .res LL_N*2
ll_split: .res LL_N*2      ; a freed slot below this goes back to s1, else to s2
ll_base: .res LL_N*2       ; subtracted from a slot for its map entry (BG2's tile 0 is slot 256)
ST_N = 4
st_free: .res ST_N*2       ; a stack: $7F bank offset, how many on it
st_n: .res ST_N*2
ll_cl: .res LL_N*2         ; columns resident: cl .. cr (inclusive), signed
ll_cr: .res LL_N*2
ll_fresh: .res LL_N*2      ; 1 = nothing resident yet
ll_tiles: .res LL_N*2      ; tiles address: low word here, bank in the *B array
ll_attr: .res LL_N*2
ll_cols: .res LL_N*2
ll_tilesB: .res LL_N*2
ll_attrB: .res LL_N*2
ll_colsB: .res LL_N*2
ll_ntiles: .res LL_N*2
ll_vmax: .res 2            ; upload budget left this frame (bytes)

.segment "ZEROPAGE"
ll: .res 2                 ; current layer × 2
lc: .res 2                 ; the column being worked on
cp: .res 4                 ; pointer into a column record
cn: .res 2                 ; cells left
ls_l: .res 2               ; wanted columns
ls_r: .res 2
ci_buf: .res 2             ; column buffer offset of this column
cb_n: .res 2               ; column buffers used this frame
ci_row: .res 2
ci_cell: .res 2
ci_id: .res 2
ci_slot: .res 2
.segment "CODE"

; StackFill: X = stack × 2, A = first slot, Y = how many: those slots pushed (the first ends on top)
StackFill:
  AI16
  sta t0
  sty t1
  stx t2
  lda st_n,x
  asl
  adc st_free,x
  pha
  lda st_n,x
  clc
  adc t1
  sta st_n,x
  plx
  lda t0
  clc
  adc t1
  dec a
  ldy t1
@fs: sta f:$7F0000,x
  inx
  inx
  dec a
  dey
  bne @fs
  rtl

; LayerInit: X = layer×2, p0 = source descriptor, A = first slot, Y = number of slots (their counts cleared). ll_map,
; ll_char, ll_tw, ll_tshift, ll_row0, ll_nrows, ll_cyc, ll_lut, ll_ref, ll_s1/s2/split/base set by the caller, the
; stacks filled (StackFill).
LayerInit:
  AI16
  stx ll
  sta t0
  sty t1
  ldy #0
  lda [p0],y
  sta ll_ncols,x
  ldy #4
  lda [p0],y
  sta ll_tiles,x
  ldy #6
  lda [p0],y
  and #$FF
  sta ll_tilesB,x
  ldy #8
  lda [p0],y
  sta ll_attr,x
  ldy #10
  lda [p0],y
  and #$FF
  sta ll_attrB,x
  ldy #12
  lda [p0],y
  sta ll_cols,x
  ldy #14
  lda [p0],y
  and #$FF
  sta ll_colsB,x
  ldy #16
  lda [p0],y
  sta ll_ntiles,x
  ; clear the lut
  tay
  lda ll_lut,x
  tax
@cl: lda #0
  sta f:$7F0000,x
  inx
  inx
  dey
  bne @cl
  ; clear the counts (slots t0 .. t0+t1-1)
  ldx ll
  lda t0
  asl
  adc ll_ref,x
  tax
  ldy t1
@cr: lda #0
  sta f:$7F0000,x
  inx
  inx
  dey
  bne @cr
  ldx ll
  lda #1
  sta ll_fresh,x
  rtl

; LayerScroll: X = layer×2, A = scroll x in pixels (signed). Brings the columns on screen in and takes the rest out,
; within the frame's upload budget (ll_vmax); what does not fit comes next frame (one spare column on the right).
LayerScroll:
  AI16
  stx ll
  sta t0
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  sta ls_l
  clc
  adc #32                    ; 33 columns when the scroll is not on a tile edge, else 32
  sta ls_r
  lda t0
  and #7
  bne :+
  dec ls_r
:
  lda ll_fresh,x
  beq @old
  stz ll_fresh,x
@reset:
  ldx ll
  lda ls_l
  sta ll_cl,x
  dec a
  sta ll_cr,x
  bra @grow
@old:
  ; no overlap at all: drop everything
  lda ll_cl,x
  sec
  sbc ls_r
  beq :+
  bpl @dropall
: lda ll_cr,x
  sec
  sbc ls_l
  bpl @dropl
@dropall:
  ldx ll
  lda ll_cr,x
  sec
  sbc ll_cl,x
  bmi @reset
  lda ll_cl,x
  jsr ColOut
  ldx ll
  inc ll_cl,x
  bra @dropall
@dropl:
  ldx ll
  lda ll_cl,x
  sec
  sbc ls_l
  bpl @dropr
  lda ll_cl,x
  jsr ColOut
  ldx ll
  inc ll_cl,x
  bra @dropl
@dropr:
  ldx ll
  lda ll_cr,x
  sec
  sbc ls_r
  beq @grow
  bmi @grow
  lda ll_cr,x
  jsr ColOut
  ldx ll
  dec ll_cr,x
  bra @dropr
@grow:
  ldx ll
  lda ll_cr,x
  sec
  sbc ls_r
  bpl @growl
  lda ll_cr,x
  inc a
  jsr ColIn
  bcs @done
  ldx ll
  inc ll_cr,x
  bra @grow
@growl:
  ldx ll
  lda ll_cl,x
  sec
  sbc ls_l
  beq @done
  bmi @done
  lda ll_cl,x
  dec a
  jsr ColIn
  bcs @done
  ldx ll
  dec ll_cl,x
  bra @growl
@done:
  rtl

; point cp at column A's record (A = column, may be outside the picture); cn = its cells (0 if none)
ColFind:
  .a16
  .i16
  ldx ll
  sta lc
  ldy ll_cyc,x
  beq @nc
@m1: cmp #$8000
  bcc @m2
  clc
  adc ll_ncols,x
  bra @m1
@m2: cmp ll_ncols,x
  bcc @in
  sec
  sbc ll_ncols,x
  bra @m2
@nc: cmp ll_ncols,x
  bcs @none                  ; (negative columns are big unsigned)
@in:
  sta t0
  asl
  adc t0                     ; ×3
  clc
  adc ll_cols,x
  sta p1
  lda ll_colsB,x
  adc #0
  sta p1+2
  lda [p1]
  sta cp
  ldy #1
  lda [p1],y
  sta cp+1
  lda [cp]
  and #$FF
  sta cn
  inc cp                     ; (records never cross a bank)
  rts
@none:
  stz cn
  rts

; ColIn: A = column. Gives each tile a slot (uploading new ones) and queues the map column. Carry set = no budget now.
ColIn:
  .a16
  .i16
  jsr ColFind
  lda cn
  clc
  adc #2
  adc vq_n
  cmp #VQ_MAX
  bcc :+
  sec
  rts
: lda cn
  asl
  asl
  asl
  asl
  asl
  adc #64
  cmp ll_vmax
  beq :+
  bcc :+
  sec
  rts
: lda ll_vmax
  sec
  sbc #64
  sta ll_vmax
  ; a column buffer of its own (the DMA reads it at the next NMI)
  lda cb_n
  cmp #CB_MAX
  bcc :+
  sec
  rts
: inc cb_n
  xba
  lsr
  lsr
  sta ci_buf
  tax
  ldy #32
  lda #0
@z: sta f:colbuf,x
  inx
  inx
  dey
  bne @z
@cell:
  lda cn
  bne :+
  jmp @write
: dec cn
  lda [cp]
  and #$FF
  sta ci_row
  ldy #1
  lda [cp],y
  sta ci_cell
  and #$0FFF
  sta ci_id
  lda cp
  clc
  adc #3
  sta cp
  lda ci_id
  asl
  ldx ll
  adc ll_lut,x
  tax
  lda f:$7F0000,x
  bne @have
  ; a new slot from the free stacks
  phx
  ldx ll
  ldy ll_s1,x
  lda st_n,y
  bne @pop
  ldy ll_s2,x
  lda st_n,y
  bne @pop
  plx
  lda #0                     ; (no slot left: a blank cell; the pools are sized so this does not happen)
  bra @put
@pop: dec a
  sta st_n,y
  asl
  adc st_free,y
  tax
  lda f:$7F0000,x
  plx
  sta f:$7F0000,x            ; lut[id] = slot
  sta ci_slot
  jsr TileUp
  lda ci_slot
@have:
  sta ci_slot
  asl
  ldx ll
  adc ll_ref,x
  tax
  lda f:$7F0000,x
  inc a
  sta f:$7F0000,x
  ; the entry: slot | attr <<8 | flips
  ldx ll
  lda ll_attr,x
  clc
  adc ci_id
  sta p2
  lda ll_attrB,x
  adc #0
  sta p2+2
  lda ci_slot
  sec
  sbc ll_base,x
  sta ci_slot
  lda [p2]
  and #$FF
  xba
  ora ci_slot
  sta ci_slot
  lda ci_cell
  and #$C000
  ora ci_slot
@put:
  pha
  lda ci_row
  clc
  ldx ll
  adc ll_row0,x
  and #31
  asl
  adc ci_buf
  tax
  pla
  sta f:colbuf,x
  jmp @cell
@write:
  ldx ll
  lda lc
  and #63
  cmp #32
  bcc :+
  clc
  adc #$400-32
: clc
  adc ll_map,x
  sta t1
  lda ll_row0,x
  asl
  asl
  asl
  asl
  asl
  clc
  adc t1
  sta t1
  lda ll_row0,x
  asl
  clc
  adc ci_buf
  adc #.loword(colbuf)
  sta t2
  lda ll_nrows,x
  asl
  tay
  lda #^colbuf
  sta t7
  lda #$81
  sta t6
  ldx t2
  lda t1
  jsl VqPush
  clc
  rts
@nob:
  sec
  rts

; TileUp: upload tile ci_id into slot ci_slot of layer ll
TileUp:
  .a16
  .i16
  ldx ll
  lda ll_tshift,x
  tay
  lda ci_id
@sh: lsr
  dey
  bne @sh
  clc
  adc ll_tilesB,x
  sta t7                     ; bank
  lda ll_tw,x
  cmp #16
  beq @b4
  lda ci_id
  and #$07FF
  asl
  asl
  asl
  asl
  bra @bo
@b4: lda ci_id
  and #$03FF
  asl
  asl
  asl
  asl
  asl
@bo: ora #$8000
  sta t2                     ; source
  ; vram = char + slot × tw
  lda ci_slot
  asl
  asl
  asl
  ldy ll_tw,x
  cpy #16
  bne :+
  asl
: clc
  adc ll_char,x
  sta t1
  lda ll_tw,x
  asl
  tay
  lda ll_vmax
  sec
  sbc #32
  sta ll_vmax
  lda #$80
  sta t6
  ldx t2
  lda t1
  jsl VqPush
  rts

; ColOut: A = column. Releases its tiles' slots.
ColOut:
  .a16
  .i16
  jsr ColFind
@cell:
  lda cn
  beq @done
  dec cn
  ldy #1
  lda [cp],y
  and #$0FFF
  asl
  ldx ll
  adc ll_lut,x
  sta t2                     ; &lut[id]
  tax
  lda f:$7F0000,x
  beq @next
  sta t0
  asl
  ldx ll
  adc ll_ref,x
  tax
  lda f:$7F0000,x
  dec a
  sta f:$7F0000,x
  bne @next
  ldx t2
  lda #0
  sta f:$7F0000,x
  ldx ll
  ldy ll_s2,x
  lda t0
  cmp ll_split,x
  bcs :+
  ldy ll_s1,x
: lda st_n,y
  asl
  adc st_free,y
  tax
  lda t0
  sta f:$7F0000,x
  tyx
  inc st_n,x
@next:
  lda cp
  clc
  adc #3
  sta cp
  bra @cell
@done:
  rts

; VqFlush: run the VRAM queue now (forced blank, loading)
VqFlush:
  AI16
  ldy #0
@q: cpy vq_n
  bcs @d
  phy
  tya
  asl
  tax
  lda vq_addr,x
  sta VMADDL
  lda vq_src,x
  sta A1T0L
  lda vq_len,x
  sta DAS0L
  A8
  lda vq_bank,x
  sta A1B0
  lda vq_mode,x
  sta VMAIN
  lda #$01
  sta DMAP0
  lda #<VMDATAL
  sta BBAD0
  lda #1
  sta MDMAEN
  A16
  ply
  iny
  bra @q
@d: stz vq_n
  stz vq_bytes
  stz cb_n
  rtl
