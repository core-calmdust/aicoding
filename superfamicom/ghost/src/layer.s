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
ll_xoff: .res LL_N*2       ; the boss loop: added to the layer's scroll (pixels) ...
ll_coff: .res LL_N*2       ; ... and taken off its source column (columns): boss.s WorldShift
; the world's (layer 0) rows when it is taller than the map (32 rows): only the rows w_wt .. w_wt+31 are in the map
; (row r at map row r & 31); as the camera moves up and down a row leaves and the next comes in (RowWin)
w_on: .res 2
w_wt: .res 2
w_nsrc: .res 2
w_out: .res 2
w_in: .res 2
w_c: .res 2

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
  ; clear the lut (a layer may have no tiles at all)
  tay
  beq @cz
  lda ll_lut,x
  tax
@cl: lda #0
  sta f:$7F0000,x
  inx
  inx
  dey
  bne @cl
@cz:
  ; clear the counts (slots t0 .. t0+t1-1)
  ldx ll
  lda t0
  asl
  adc ll_ref,x
  tax
  ldy t1
  beq @cd
@cr: lda #0
  sta f:$7F0000,x
  inx
  inx
  dey
  bne @cr
@cd: ldx ll
  stz ll_xoff,x
  stz ll_coff,x
  lda #AH_NONE
  sta f:ah_c,x
  lda #1
  sta ll_fresh,x
  jsl RwInval
  ldx ll
  rtl

; AhDropAll: every layer's column ahead out again, before the boss's lap moves the columns' records under them (one
; left part in came back over a column of other cells: こあ 2026-12-18「ラスボス倒したらしばらく停止しました」)
AhDropAll:
  .a16
  .i16
  ldx #0
: stx ll
  jsr AhDrop
  ldx ll
  inx
  inx
  cpx #6
  bne :-
  rtl

; RwInval: RowWin's per map column numbers forgotten (a new world, or its columns' records moved: the boss's lap)
RwInval:
  .a16
  .i16
  phx
  ldx #126
  lda #$8000
: sta f:RW_COL,x
  dex
  dex
  bpl :-
  plx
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
: lda ls_r
  sta f:ll_wr,x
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
  bpl @drop0
: lda ll_cr,x
  sec
  sbc ls_l
  bpl @dropl
@drop0:
  jsr AhDrop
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
  beq @ahk
  bmi @ahk
  dec a                      ; (one past the right edge stays: LayerAhead's, coming on next)
  beq @ahk
  lda ll_cr,x
  jsr ColOut
  ldx ll
  dec ll_cr,x
  bra @dropr
@ahk:
  ldx ll                     ; the column ahead: still the one after the right edge, else out again
  lda f:ah_c,x
  cmp #AH_NONE
  beq @grow
  dec a
  cmp ll_cr,x
  beq @grow
  jsr AhDrop
@grow:
  ldx ll
  lda ll_cr,x
  sec
  sbc ls_r
  bpl @growl
  lda ll_cr,x
  inc a
  cmp f:ah_c,x
  bne :+
  lda #0                     ; (come on screen part in: the rest now)
  jsr AhCells
  bra :++
: jsr ColIn
: bcs @done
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

RW_COL = $7FE100            ; RowWin's per map column numbers (bank $7F, free in play: VPROF uses $7FE000-$7FE03F)
RW_TOP = $7FE180
RW_LO = $7FE200
RW_HI = $7FE280
rw_ow = $7FE300
rw_len = $7FE302
rw_late = $7FE304          ; 1 = RowWin called from RowWinLate
rw_dn = $7FE306            ; 1 = this step goes down
RW_CP = $7FE380            ; per map column: its record (cp, bank) and its length in bytes, for the column RW_COL
RW_CB = $7FE400
RW_LEN = $7FE480
.segment "HIBSS"
ll_wr: .res LL_N*2         ; the right column wanted on screen (LayerScroll): one more may be in, ahead
ah_c: .res LL_N*2          ; the column after that coming in a few cells a frame ($8000: none; off screen till then)
ah_k: .res LL_N*2          ;   its cells done (from the record's start)
ah_buf: .res LL_N*64       ;   its map entries, by map row
ah_t: .res 2               ; AhCells: 1 = while the frame has time
.segment "CODE"
AH_NONE = $8000
AH_END = 206               ; LayerAhead works on to about this line (its cell ~2.5 lines; the NMI at 225)

; LayerAhead (the frame's end, with the time left): the column after the right edge of each layer comes in a few cells
; a frame, so that scrolling on finds it in already (a column of the world can take 70 lines in one frame: with two
; layers' at once it dropped frames). At most 34 columns in then, as tools/pack.js sizes the slots for.
LayerAhead:
  AI16
  lda #3000                  ; the NMI's budget left (StageScroll's, less what came after)
  sec
  sbc vq_bytes
  bcs :+
  lda #0
: cmp #1100
  bcc :+
  lda #1100
: sta ll_vmax
  ldx #0
@l: stx ll
  lda ll_fresh,x
  bne @n
  lda f:ah_c,x
  cmp #AH_NONE
  bne @go                    ; (one under way)
  lda ll_cr,x
  cmp f:ll_wr,x
  bne @n                     ; (not ahead yet, or ahead already)
  inc a
  sta f:ah_c,x
  lda #0
  sta f:ah_k,x
  txa                        ; its map entries: blank
  asl
  asl
  asl
  asl
  asl
  tax
  ldy #32
  lda #0
: sta f:ah_buf,x
  inx
  inx
  dey
  bne :-
@go: lda #1                  ; (while there is time)
  jsr AhCells
  bcs @r
  ldx ll
  inc ll_cr,x
@n: ldx ll
  inx
  inx
  cpx #6
  bne @l
@r: rtl

; AhCells: layer ll's column ahead (ah_c), on from cell ah_k; A = 1: only while the frame has time. Carry clear = all
; in (its map column queued, ah_c none: the caller takes it as in); set = not yet.
AhCells:
  .a16
  .i16
  sta f:ah_t
  ldx ll
  lda f:ah_c,x
  jsr ColFind
  ldx ll
  lda f:ah_k,x
  beq @cell
  sta t0                     ; (past the cells done; never below none: a stale count ran it through 64K cells)
  lda cn
  sec
  sbc t0
  bcs :+
  lda #0
: sta cn
  lda t0
  asl
  adc t0
  adc cp
  sta cp
@cell:
  lda cn
  beq @done
  lda f:ah_t
  beq :++
  jsr VLine0
  cmp #232                   ; (232-261: the blank before this frame's work: early)
  bcs :+
  cmp #AH_END
  bcs @no
: 
: lda vq_n                   ; (the tile, the map column at the end)
  clc
  adc #3
  cmp #VQ_MAX
  bcs @no
  lda ll_vmax
  cmp #32+64
  bcc @no
  dec cn
  lda [cp]
  and #$FF
  sta ci_row
  ldy #1
  lda [cp],y
  sta ci_cell
  lda cp
  clc
  adc #3
  sta cp
  ldx ll
  lda f:ah_k,x
  inc a
  sta f:ah_k,x
  jsr InWin
  bcs @cell
  jsr CellIn
  pha
  lda ll
  asl
  asl
  asl
  asl
  asl
  sta t0
  lda ci_row
  ldx ll
  clc
  adc ll_row0,x
  and #31
  asl
  adc t0
  tax
  pla
  sta f:ah_buf,x
  bra @cell
@no: sec
  rts
@done:
  jsr RwNote
  lda cb_n                   ; the map column: into a column buffer, queued
  cmp #CB_MAX
  bcs @no
  inc cb_n
  xba
  lsr
  lsr
  sta ci_buf
  clc
  adc #.loword(colbuf)
  tay
  lda ll
  asl
  asl
  asl
  asl
  asl
  clc
  adc #.loword(ah_buf)
  tax
  lda #63
  phb
  mvn #^ah_buf, #^colbuf
  plb
  ldx ll
  lda #AH_NONE
  sta f:ah_c,x
  jsr ColWrite
  clc
  rts

; AhDrop: layer ll's column ahead, part in, out again (its first ah_k cells): when it is no longer the one after the
; right edge, when all go out (no overlap, the world's row window jumping). (The boss loop's shift needs none: its laps
; are copies of each other, as for the columns in.)
AhDrop:
  .a16
  .i16
  ldx ll
  lda f:ah_c,x
  cmp #AH_NONE
  beq @r
  jsr ColFind
  ldx ll
  lda f:ah_k,x
  sta f:ah_t                 ; (cells left to take out)
  lda #AH_NONE
  sta f:ah_c,x
@cell:
  lda f:ah_t
  beq @r
  dec a
  sta f:ah_t
  lda [cp]
  and #$FF
  sta ci_row
  jsr InWin
  bcs :+
  ldy #1
  lda [cp],y
  jsr CellOut
: lda cp
  clc
  adc #3
  sta cp
  bra @cell
@r: rts
VLine0:
  .a16
  A8
  lda f:$002137
  lda f:$00213F
  lda f:$00213D
  xba
  lda f:$00213D
  and #1
  xba
  A16
  rts

; point cp at column A's record (A = column, may be outside the picture); cn = its cells (0 if none)
ColFind:
  .a16
  .i16
  ldx ll
  sta lc
  sec
  sbc ll_coff,x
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
  lda cp
  clc
  adc #3
  sta cp
  jsr InWin
  bcs @cell
  jsr CellIn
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
  jsr RwNote
; ColWrite: column lc's map entries (colbuf at ci_buf) queued
ColWrite:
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

; InWin: carry set = row ci_row of layer ll is outside the world's row window (only layer 0 has one)
InWin:
  .a16
  .i16
  lda ll
  bne @in
  lda w_on
  beq @in
  lda ci_row
  sec
  sbc w_wt
  cmp #32
  rts                        ; (carry set when outside)
@in: clc
  rts

; CellIn: the cell ci_cell (tile id | flips) of layer ll gets a slot (its tile uploaded if new): A = its map entry
CellIn:
  .a16
  .i16
  lda ci_cell
  and #$0FFF
  sta ci_id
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
  rts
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
  rts

; TileUp: upload tile ci_id into slot ci_slot of layer ll
TileUp:
  .a16
  .i16
  ldx ll
  lda ci_id                  ; (its bank: id >> 10, or >> 11 for 2bpp)
  xba
  and #$FF
  lsr
  lsr
  ldy ll_tshift,x
  cpy #11
  bne :+
  lsr
: clc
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
@bo: clc                     ; (+ the block's low address: $8000, or where a small block sits in its bank)
  adc ll_tiles,x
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
  lda ll                     ; the world: only its cells in the row window (by halving: the cells stand by row), not
  bne @wc                    ; each of a tall column's 40+ looked at; the other layers: all
  lda w_on
  beq @wc
  stz t0
  lda cn
  sta t1
  lda w_wt
  jsr RwLb
  lda t0
  pha                        ; (the first in)
  lda cn
  sta t1
  lda w_wt
  clc
  adc #32
  jsr RwLb
  pla
  sta t1
  lda t0
  sec
  sbc t1
  sta cn                     ; (the count in)
  lda t1
  asl
  adc t1
  adc cp
  sta cp
@wc: lda cn
  beq @done
  dec cn
  ldy #1
  lda [cp],y
  jsr CellOut
  lda cp
  clc
  adc #3
  sta cp
  bra @wc
@done:
  rts

; CellOut: A = a cell (tile id | flips) of layer ll: its slot's count down, the slot freed at 0
CellOut:
  .a16
  .i16
  and #$0FFF
  asl
  ldx ll
  adc ll_lut,x
  sta t2                     ; &lut[id]
  tax
  lda f:$7F0000,x
  beq @r
  sta t0
  asl
  ldx ll
  adc ll_ref,x
  tax
  lda f:$7F0000,x
  dec a
  sta f:$7F0000,x
  bne @r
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
@r: rts

; ---- RowWin: A = the world's scroll y (the row on the screen's first world line). Keeps the world's row window
; around it: a row a frame when it moves; all at once (the columns dropped and brought back) when it jumps.
RowWin:
  AI16
  stz ll
  ldx w_on
  bne :+
  rtl
: lsr
  lsr
  lsr
  sec
  sbc #3
  bpl :+
  lda #0
: cmp w_nsrc
  bcc :+
  lda w_nsrc
: sta t3                     ; the wanted top
  lda ll_fresh
  beq :+
  lda t3                     ; (nothing in yet)
  sta w_wt
  rtl
: lda t3
  sec
  sbc w_wt
  beq @r
  bpl :+
  eor #$FFFF
  inc a
: cmp #3
  bcc @step0
  ; a jump: out with every column (the one coming in ahead too), the new window, in again (LayerScroll brings them)
  jsr AhDrop
@drop: lda ll_cr
  sec
  sbc ll_cl
  bmi :+
  lda ll_cl
  jsr ColOut
  inc ll_cl
  bra @drop
: lda #1
  sta ll_fresh
  lda t3
  sta w_wt
@r: rtl
@step0: ; one row off: left to the frame's end when it has time (RowWinLate; the window has a row to spare each way),
  ; two: now
  cmp #2
  bcs @step
  lda f:rw_late
  bne @step
  rtl
@step:
  lda t3
  cmp w_wt
  bcc @up
  lda w_wt                   ; down: row wt out, wt+32 in
  sta w_out
  clc
  adc #32
  sta w_in
  inc w_wt
  bra @go
@up: lda w_wt                ; up: row wt+31 out, wt-1 in
  clc
  adc #31
  sta w_out
  lda w_wt
  dec a
  sta w_in
  dec w_wt
@go: ; the row buffer: blank, then each column's cell on the new row
  ldx #0
  lda #0
: sta f:rowbuf,x
  inx
  inx
  cpx #128
  bne :-
  ; per resident column, where its cells stand against the window (RW_LO: the first cell at or below the window's top
  ; row, RW_HI: the first below its bottom; byte offsets in the record, kept per map column for the column RW_COL as of
  ; the window top RW_TOP): a step looks at one cell each end, not the whole column (a tall world's column has 40+
  ; cells; going through all of every column took ~70% of a frame, こあ 2026-12-17「4連の敵などは遅延」). A column
  ; whose numbers are not for it or not for this window is counted once from the start.
  lda w_out                  ; (the window's top before this step: down, row wt out; up, row wt-1 in)
  clc
  adc #32
  cmp w_in
  beq :+
  lda #0
  sta f:rw_dn
  lda w_in
  inc a
  bra :++
: lda #1
  sta f:rw_dn
  lda w_out
: sta f:rw_ow
  lda ll_cl
  sta w_c
@col: lda w_c
  sec
  sbc ll_cr
  beq :+
  bmi :+
  jmp @wr
: lda w_c
  and #63
  asl
  tax
  lda f:RW_COL,x
  cmp w_c
  beq @hit
  lda w_c                    ; (a column new to this map column: its record found once, kept with its length)
  jsr ColFind
  lda w_c
  and #63
  asl
  tax
  lda w_c
  sta f:RW_COL,x
  lda cp
  sta f:RW_CP,x
  lda cp+2
  sta f:RW_CB,x
  lda cn
  asl
  adc cn
  sta f:RW_LEN,x
  bra @cnt
@hit: lda f:RW_CP,x
  sta cp
  lda f:RW_CB,x
  sta cp+2
  lda f:RW_TOP,x
  cmp f:rw_ow
  beq @fast
@cnt: jsr RwCount
@fast: lda f:rw_dn
  beq @fup
  ; down: the cell at LO out if it is row w_out, the cell at HI in if it is row w_in
  lda f:RW_LO,x
  tay
  cmp f:RW_LEN,x
  bcs @d2
  lda [cp],y
  and #$FF
  cmp w_out
  bne @d2
  iny
  lda [cp],y
  jsr CellOut
  lda w_c
  and #63
  asl
  tax
  lda f:RW_LO,x
  clc
  adc #3
  sta f:RW_LO,x
@d2: lda f:RW_HI,x
  tay
  cmp f:RW_LEN,x
  bcs @nc
  lda [cp],y
  and #$FF
  cmp w_in
  bne @nc
  jsr @in
  lda f:RW_HI,x
  clc
  adc #3
  sta f:RW_HI,x
  bra @nc
@fup: ; up: the cell before HI out if it is row w_out, the cell before LO in if it is row w_in
  lda f:RW_HI,x
  beq @u2
  dec a
  dec a
  dec a
  tay
  lda [cp],y
  and #$FF
  cmp w_out
  bne @u2
  iny
  lda [cp],y
  jsr CellOut
  lda w_c
  and #63
  asl
  tax
  lda f:RW_HI,x
  sec
  sbc #3
  sta f:RW_HI,x
@u2: lda f:RW_LO,x
  beq @nc
  dec a
  dec a
  dec a
  tay
  lda [cp],y
  and #$FF
  cmp w_in
  bne @nc
  jsr @in
  lda f:RW_LO,x
  sec
  sbc #3
  sta f:RW_LO,x
@nc: lda w_wt                ; (its numbers now for the new top)
  sta f:RW_TOP,x
  inc w_c
  jmp @col
@in: ; the cell at Y (its row byte) in: its map entry into the row buffer; X = the map column's index again after
  sta ci_row
  iny
  lda [cp],y
  sta ci_cell
  jsr CellIn
  pha
  lda w_c
  and #63
  asl
  tax
  pla
  sta f:rowbuf,x
  rts
@wr: ; the column coming in ahead (LayerAhead): its cells in so far the same, its entry in its own buffer (the map
  ; row's out and in rows share a map row)
  lda f:ah_c
  cmp #AH_NONE
  beq @wr2
  jsr ColFind
  lda f:ah_k
  sta cn
  lda w_in
  and #31
  asl
  tax
  lda #0
  sta f:ah_buf,x
@pc: lda cn
  beq @wr2
  dec cn
  lda [cp]
  and #$FF
  cmp w_out
  bne :+
  ldy #1
  lda [cp],y
  jsr CellOut
  bra @pn
: cmp w_in
  bne @pn
  sta ci_row
  ldy #1
  lda [cp],y
  sta ci_cell
  jsr CellIn
  pha
  lda w_in
  and #31
  asl
  tax
  pla
  sta f:ah_buf,x
@pn: lda cp
  clc
  adc #3
  sta cp
  bra @pc
@wr2: ; the map row (two 32-entry halves)
  lda #^rowbuf
  sta t7
  lda #$80
  sta t6
  lda w_in
  and #31
  asl
  asl
  asl
  asl
  asl
  clc
  adc #VR_MAP1
  pha
  ldx #.loword(rowbuf)
  ldy #64
  jsl VqPush
  pla
  clc
  adc #$400
  ldx #.loword(rowbuf)+64
  ldy #64
  jsl VqPush
  rtl

; RwCount (RowWin): X = a map column × 2, cp its record → RW_LO / RW_HI for the window top rw_ow: the first cell at
; or below the top, the first below the bottom (the cells stand by row: halving, not one by one). Keeps X. t0-t4.
RwCount:
  .a16
  .i16
  lda f:rw_ow
  sta f:RW_TOP,x
  lda f:RW_LEN,x
  sta f:rw_len
  stx t4
  ldx #3
  jsr DivU8
  sta t1
  sta t3                     ; (the cells)
  stz t0
  lda f:rw_ow
  jsr RwLb
  lda t0
  asl
  adc t0
  ldx t4
  sta f:RW_LO,x
  lda t3
  sta t1
  lda f:rw_ow
  clc
  adc #32
  jsr RwLb
  lda t0
  asl
  adc t0
  ldx t4
  sta f:RW_HI,x
  ldx t4
  rts
RwLb: ; A = a row → t0 = the first cell (index, from t0 below t1) at or below it (Y, t2 used)
  sta t2
@bl: lda t0
  cmp t1
  bcs @bd
  clc
  adc t1
  lsr
  pha
  asl
  adc 1,s
  tay
  lda [cp],y
  and #$FF
  cmp t2
  bcs @bh
  pla
  inc a
  sta t0
  bra @bl
@bh: pla
  sta t1
  bra @bl
@bd: rts

; RwNote: the world's column lc just came in (ColIn, AhCells) → its RowWin numbers now, not all at once at the next
; row step (a long level stretch left them all to count in one frame)
RwNote:
  .a16
  .i16
  lda ll
  bne @r
  lda w_on
  beq @r
  lda lc
  jsr ColFind
  lda lc
  and #63
  asl
  tax
  lda lc
  sta f:RW_COL,x
  lda cp
  sta f:RW_CP,x
  lda cp+2
  sta f:RW_CB,x
  lda cn
  asl
  adc cn
  sta f:RW_LEN,x
  lda w_wt
  sta f:rw_ow
  jsr RwCount
@r: rts

; RowWinLate (the frame's end): the world's row window's step left by RowWin, now if the frame has time (to line 150:
; a step is up to ~60 lines), else at the next frame's RowWin or end
RowWinLate:
  AI16
  lda w_on
  beq @r
  jsr VLine0
  cmp #150
  bcs @r
  lda #1
  sta f:rw_late
  lda cam_y+2
  jsl RowWin
  lda #0
  sta f:rw_late
@r: rtl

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
