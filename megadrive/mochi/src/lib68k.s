| Integer helpers the 68000 lacks (gcc calls these for 32-bit multiply / divide). Own code, not libgcc.
    .text
    .globl __mulsi3
__mulsi3:                     | (a, b) -> a*b, low 32 bits: al*bl + ((al*bh + ah*bl) << 16)
    move.w  6(%sp), %d0
    mulu.w  8(%sp), %d0
    move.w  4(%sp), %d1
    mulu.w  10(%sp), %d1
    add.w   %d1, %d0
    swap    %d0
    clr.w   %d0
    move.w  6(%sp), %d1
    mulu.w  10(%sp), %d1
    add.l   %d1, %d0
    rts

    .globl __udivsi3
__udivsi3:                    | (n, d) -> n/d unsigned
    move.l  4(%sp), %d0
    move.l  8(%sp), %d1
    bsr.s   udivmod
    rts
    .globl __umodsi3
__umodsi3:
    move.l  4(%sp), %d0
    move.l  8(%sp), %d1
    bsr.s   udivmod
    move.l  %d1, %d0
    rts
    .globl __divsi3
__divsi3:
    move.l  %d2, -(%sp)
    move.l  8(%sp), %d0
    move.l  12(%sp), %d1
    moveq   #0, %d2
    tst.l   %d0
    bpl.s   1f
    neg.l   %d0
    eori.b  #1, %d2
1:  tst.l   %d1
    bpl.s   2f
    neg.l   %d1
    eori.b  #1, %d2
2:  bsr.s   udivmod
    tst.b   %d2
    beq.s   3f
    neg.l   %d0
3:  move.l  (%sp)+, %d2
    rts
    .globl __modsi3
__modsi3:
    move.l  %d2, -(%sp)
    move.l  8(%sp), %d0
    move.l  12(%sp), %d1
    moveq   #0, %d2
    tst.l   %d0
    bpl.s   1f
    neg.l   %d0
    moveq   #1, %d2
1:  tst.l   %d1
    bpl.s   2f
    neg.l   %d1
2:  bsr.s   udivmod
    move.l  %d1, %d0
    tst.b   %d2
    beq.s   3f
    neg.l   %d0
3:  move.l  (%sp)+, %d2
    rts

| d0 / d1 -> quotient d0, remainder d1 (unsigned, shift-subtract; d1 != 0)
udivmod:
    movem.l %d2-%d3, -(%sp)
    cmp.l   #0xFFFF, %d1
    bhi.s   7f
    | a 16-bit divisor: two divu.w steps
    move.l  %d0, %d2
    clr.w   %d2
    swap    %d2               | n >> 16
    divu.w  %d1, %d2          | r_hi : q_hi
    move.w  %d2, %d3
    move.w  %d0, %d2          | r_hi : n_lo
    divu.w  %d1, %d2          | r : q_lo
    move.w  %d3, %d0
    swap    %d0
    move.w  %d2, %d0
    clr.w   %d2
    swap    %d2
    move.l  %d2, %d1
    movem.l (%sp)+, %d2-%d3
    rts
7:  move.l  %d1, %d3          | divisor
    moveq   #0, %d1           | remainder
    moveq   #31, %d2
4:  add.l   %d0, %d0
    addx.l  %d1, %d1
    cmp.l   %d3, %d1
    bcs.s   5f
    sub.l   %d3, %d1
    addq.l  #1, %d0
5:  dbra    %d2, 4b
    movem.l (%sp)+, %d2-%d3
    rts

| ---- memset / memcpy / fill32: long-word moves when aligned, 8 per loop ----
    .globl memset
memset:                       | (d, c, n)
    move.l  4(%sp), %a0
    move.l  8(%sp), %d1
    move.l  12(%sp), %d0
    beq.s   9f
    and.w   #0xFF, %d1
    move.b  %d1, -(%sp)
    move.w  (%sp)+, %d1        | high byte = c
    move.b  11(%sp), %d1       | low byte = c
    move.w  %d1, -(%sp)
    swap    %d1
    move.w  (%sp)+, %d1        | byte replicated x4
    btst    #0, 7(%sp)          | odd start: one byte
    beq.s   3f
    move.b  %d1, (%a0)+
    subq.l  #1, %d0
    beq.s   9f
3:  cmp.l   #32, %d0
    blo.s   5f
4:  move.l  %d1, (%a0)+
    move.l  %d1, (%a0)+
    move.l  %d1, (%a0)+
    move.l  %d1, (%a0)+
    move.l  %d1, (%a0)+
    move.l  %d1, (%a0)+
    move.l  %d1, (%a0)+
    move.l  %d1, (%a0)+
    sub.l   #32, %d0
    cmp.l   #32, %d0
    bhs.s   4b
5:  tst.l   %d0
    beq.s   9f
6:  move.b  %d1, (%a0)+
    subq.l  #1, %d0
    bne.s   6b
9:  move.l  4(%sp), %d0
    rts

    .globl memcpy
memcpy:                       | (d, s, n)
    move.l  4(%sp), %a0
    move.l  8(%sp), %a1
    move.w  %a0, %d1
    move.w  %a1, %d0
    eor.w   %d0, %d1           | same alignment?  (only bit 0 matters)
    move.l  12(%sp), %d0
    beq.s   9f
    btst    #0, %d1
    bne.s   6f
    move.l  %a0, %d1
    btst    #0, %d1
    beq.s   3f
    move.b  (%a1)+, (%a0)+
    subq.l  #1, %d0
    beq.s   9f
3:  cmp.l   #32, %d0
    blo.s   6f
4:  move.l  (%a1)+, (%a0)+
    move.l  (%a1)+, (%a0)+
    move.l  (%a1)+, (%a0)+
    move.l  (%a1)+, (%a0)+
    move.l  (%a1)+, (%a0)+
    move.l  (%a1)+, (%a0)+
    move.l  (%a1)+, (%a0)+
    move.l  (%a1)+, (%a0)+
    sub.l   #32, %d0
    cmp.l   #32, %d0
    bhs.s   4b
6:  tst.l   %d0
    beq.s   9f
7:  move.b  (%a1)+, (%a0)+
    subq.l  #1, %d0
    bne.s   7b
9:  move.l  4(%sp), %d0
    rts

    .globl fill32
fill32:                       | (u32 *p, u32 v, u16 n longs) — n passed as int
    move.l  4(%sp), %a0
    move.l  8(%sp), %d1
    move.l  12(%sp), %d0
    beq.s   9f
    subq.w  #1, %d0
1:  move.l  %d1, (%a0)+
    dbra    %d0, 1b
9:  rts

| ---- canvas glyph core ----
| void blit_core(u32 *p, const u16 *rows, int n, int rep, int shift, u32 col, int phase, int skip, u16 *used, const u32 *exp)
| rows are already clipped/masked; each row: v = row << shift, bytes 0..2 of v go to tiles p, p+8, p+16 (longs);
| p walks down a long per pixel row, and skip bytes more at each tile-row boundary. used[0..2] get a bit per tile row.
    .globl blit_core
blit_core:
    movem.l %d2-%d7/%a2-%a5, -(%sp)     | 10 regs: args from 44(sp)
    move.l  44(%sp), %a0
    move.l  48(%sp), %a1
    move.l  52(%sp), %d2
    move.l  56(%sp), %d3
    move.l  60(%sp), %d4
    move.l  64(%sp), %d7
    move.l  68(%sp), %d6
    move.l  72(%sp), %a3
    move.l  76(%sp), %a4
    move.l  80(%sp), %a2
    moveq   #1, %d5
    subq.w  #1, %d2
    bmi     9f
1:  moveq   #0, %d0
    move.w  (%a1)+, %d0
    lsl.l   %d4, %d0
    move.w  %d3, %a5
2:  tst.l   %d0
    beq     6f
    | byte 0
    move.l  %d0, %d1
    clr.w   %d1
    swap    %d1
    lsr.w   #8, %d1
    beq.s   3f
    add.w   %d1, %d1
    add.w   %d1, %d1
    move.l  0(%a2,%d1.w), %d1
    not.l   %d1
    and.l   %d1, (%a0)
    not.l   %d1
    and.l   %d7, %d1
    or.l    %d1, (%a0)
    or.w    %d5, (%a4)
3:  | byte 1
    move.l  %d0, %d1
    swap    %d1
    and.w   #0xFF, %d1
    beq.s   4f
    add.w   %d1, %d1
    add.w   %d1, %d1
    move.l  0(%a2,%d1.w), %d1
    not.l   %d1
    and.l   %d1, 32(%a0)
    not.l   %d1
    and.l   %d7, %d1
    or.l    %d1, 32(%a0)
    or.w    %d5, 2(%a4)
4:  | byte 2
    move.w  %d0, %d1
    lsr.w   #8, %d1
    beq.s   6f
    add.w   %d1, %d1
    add.w   %d1, %d1
    move.l  0(%a2,%d1.w), %d1
    not.l   %d1
    and.l   %d1, 64(%a0)
    not.l   %d1
    and.l   %d7, %d1
    or.l    %d1, 64(%a0)
    or.w    %d5, 4(%a4)
6:  addq.l  #4, %a0
    addq.w  #1, %d6
    cmp.w   #8, %d6
    bne.s   7f
    moveq   #0, %d6
    add.l   %a3, %a0
    add.w   %d5, %d5
7:  subq.w  #1, %a5
    cmp.w   #0, %a5
    bne     2b
    dbra    %d2, 1b
9:  movem.l (%sp)+, %d2-%d7/%a2-%a5
    rts

| ---- canvas text core: a whole string at once ----
| void blit_stream(u32 *p, const u8 *sb, int stride, int ncols, int nrows, int rep, int s, u32 col, int phase, int skip,
|                  u8 *used, const u32 *exp)
| sb holds nrows rows of stride bytes; column j of the tiles (p + j*8 longs) gets ((sb[r][j] << 8 | sb[r][j+1]) >> s) & 255
| as its pixel mask in each row r (rep pixel rows per r). used[j] gets a bit per tile row touched.
    .globl blit_stream
blit_stream:
    movem.l %d2-%d7/%a2-%a6, -(%sp)     | 11 regs = 44 bytes: args from 48(sp)
    move.l  48(%sp), %a6                | p (column start)
    move.l  52(%sp), %a1                | sb
    move.l  56(%sp), %a5                | stride
    move.l  60(%sp), %d2                | ncols
    subq.w  #1, %d2
    bmi     9f
    move.l  72(%sp), %d4                | s
    move.l  76(%sp), %d7                | col
    move.l  84(%sp), %a3                | skip
    move.l  88(%sp), %a4                | used
    move.l  92(%sp), %a2                | exp
1:  | ---- one column ----
    move.l  %a6, %a0
    move.l  %a1, -(%sp)                 | keep this column's sb start
    move.w  %d2, -(%sp)                 | and the column counter
    move.l  6+80(%sp), %d6              | phase
    moveq   #1, %d5
    move.l  6+64(%sp), %d2              | nrows
    subq.w  #1, %d2
2:  move.b  (%a1), %d0
    lsl.w   #8, %d0
    move.b  1(%a1), %d0
    lsr.w   %d4, %d0
    and.w   #0xFF, %d0
    add.l   %a5, %a1
    move.l  6+68(%sp), %d3              | rep
    subq.w  #1, %d3
    tst.w   %d0
    beq.s   5f
    add.w   %d0, %d0
    add.w   %d0, %d0
    move.l  0(%a2,%d0.w), %d1           | mask
    move.l  %d1, %d0
    not.l   %d0                         | ~mask
    and.l   %d7, %d1                    | col & mask
3:  and.l   %d0, (%a0)
    or.l    %d1, (%a0)+
    or.b    %d5, (%a4)
    addq.w  #1, %d6
    cmp.w   #8, %d6
    bne.s   4f
    moveq   #0, %d6
    add.l   %a3, %a0
    add.b   %d5, %d5
4:  dbra    %d3, 3b
    dbra    %d2, 2b
    bra.s   8f
5:  | empty row: just walk down rep rows
    addq.l  #4, %a0
    addq.w  #1, %d6
    cmp.w   #8, %d6
    bne.s   6f
    moveq   #0, %d6
    add.l   %a3, %a0
    add.b   %d5, %d5
6:  dbra    %d3, 5b
    dbra    %d2, 2b
8:  move.w  (%sp)+, %d2
    move.l  (%sp)+, %a1
    addq.l  #1, %a1
    lea     32(%a6), %a6
    addq.l  #1, %a4
    dbra    %d2, 1b
9:  movem.l (%sp)+, %d2-%d7/%a2-%a6
    rts

| sway_send(q, n, base, cmd): n tiles of the swaying scenery (draw.c sway_vblank) by DMA, in V-blank. q: (VRAM tile,
| picture tile) pairs; base: the pictures' address / 2; cmd: a RAM word (the command's second half is written from RAM:
| the 68000 prefetch caveat, as vdp.c dma_go). Each tile is 16 words and 32-aligned (no 128 KB edge inside).
    .globl sway_send
sway_send:
    movem.l %d2-%d4/%a2, -(%sp)
    move.l  20(%sp), %a0
    move.w  26(%sp), %d4
    move.l  28(%sp), %d3
    move.l  32(%sp), %a2
    lea     0xC00004, %a1
    subq.w  #1, %d4
    bmi.s   9f
1:  moveq   #0, %d0
    move.w  (%a0)+, %d0
    lsl.w   #5, %d0               | the VRAM address
    moveq   #0, %d1
    move.w  (%a0)+, %d1
    lsl.l   #4, %d1
    add.l   %d3, %d1              | the source / 2
    move.l  #0x93109400, (%a1)    | 16 words
    move.w  #0x9500, %d2
    move.b  %d1, %d2
    move.w  %d2, (%a1)
    move.w  %d1, %d2
    lsr.w   #8, %d2
    or.w    #0x9600, %d2
    move.w  %d2, (%a1)
    swap    %d1
    and.w   #0x7F, %d1
    or.w    #0x9700, %d1
    move.w  %d1, (%a1)
    move.w  %d0, %d2
    and.w   #0x3FFF, %d2
    or.w    #0x4000, %d2
    move.w  %d2, (%a1)
    rol.w   #2, %d0
    and.w   #3, %d0
    or.w    #0x80, %d0
    move.w  %d0, (%a2)
    move.w  (%a2), (%a1)
    dbra    %d4, 1b
9:  movem.l (%sp)+, %d2-%d4/%a2
    rts

| One entry of the V-blank's DMA queue (vdp.c dq: src.l, dst.w, words.w, kind.b): kinds 0 and 3 a DMA to VRAM along
| (VDP step 2) / down a plane's column (step 128), 4 and 5 the 68000 writing the words along / down. In C (gcc with
| combine off) an entry cost ~70 instructions, ~2.5 lines in the site's core, and a scroll unrolling queues 20 or more.
    .globl dq_one
dq_one:
    move.l  4(%sp), %a1
    movem.l %d2-%d3, -(%sp)
    lea     0xC00004, %a0
    move.l  (%a1)+, %d1         | src
    move.w  (%a1)+, %d2         | dst
    move.w  (%a1)+, %d0         | words
    btst    #0, (%a1)           | 3, 5: down a column
    beq.s   1f
    move.w  #0x8F80, (%a0)
    bra.s   2f
1:  move.w  #0x8F02, (%a0)
2:  btst    #2, (%a1)           | 4, 5: the 68000
    bne.s   5f
    move.w  %d0, %d3
    andi.w  #0xFF, %d3
    ori.w   #0x9300, %d3
    move.w  %d3, (%a0)
    lsr.w   #8, %d0
    ori.w   #0x9400, %d0
    move.w  %d0, (%a0)
    lsr.l   #1, %d1
    move.w  %d1, %d3
    andi.w  #0xFF, %d3
    ori.w   #0x9500, %d3
    move.w  %d3, (%a0)
    move.w  %d1, %d3
    lsr.w   #8, %d3
    ori.w   #0x9600, %d3
    move.w  %d3, (%a0)
    swap    %d1
    andi.w  #0x7F, %d1
    ori.w   #0x9700, %d1
    move.w  %d1, (%a0)
    move.w  %d2, %d3
    andi.w  #0x3FFF, %d3
    ori.w   #0x4000, %d3
    move.w  %d3, (%a0)
    rol.w   #2, %d2
    andi.w  #3, %d2
    ori.w   #0x80, %d2
    move.w  %d2, -(%sp)
    move.w  (%sp)+, (%a0)       | (the word that starts the DMA read from RAM: the 68000's prefetch caveat)
    bra.s   9f
5:  move.w  %d2, %d3
    andi.w  #0x3FFF, %d3
    ori.w   #0x4000, %d3
    move.w  %d3, (%a0)
    rol.w   #2, %d2
    andi.w  #3, %d2
    move.w  %d2, (%a0)
    move.l  %d1, %a1
    subq.l  #4, %a0             | the data port
    subq.w  #1, %d0
6:  move.w  (%a1)+, (%a0)
    dbra    %d0, 6b
9:  movem.l (%sp)+, %d2-%d3
    rts

| A row of a canvas's map words (canvas.c cv_flush): out, tpal, the plane A shadow, the first cell's word, n, pa.
| A cell with nothing drawn (0xFF) shows the shadow's word on plane A (pa), else 0. In C ~0.6 line a cell in the core.
    .globl cv_maprow
cv_maprow:
    movem.l %d2-%d4/%a2, -(%sp)
    move.l  20(%sp), %a0
    move.l  24(%sp), %a1
    move.l  28(%sp), %a2
    move.l  32(%sp), %d1
    move.l  36(%sp), %d2
    move.l  40(%sp), %d4
    subq.w  #1, %d2
    bmi.s   9f
1:  moveq   #0, %d0
    move.b  (%a1)+, %d0
    cmp.b   #0xFF, %d0
    beq.s   3f
    andi.w  #3, %d0
    ror.w   #3, %d0
    or.w    %d1, %d0
    move.w  %d0, (%a0)+
    addq.l  #2, %a2
    addq.w  #1, %d1
    dbra    %d2, 1b
    bra.s   9f
3:  tst.b   %d4
    beq.s   4f
    move.w  (%a2)+, (%a0)+
    addq.w  #1, %d1
    dbra    %d2, 1b
    bra.s   9f
4:  clr.w   (%a0)+
    addq.l  #2, %a2
    addq.w  #1, %d1
    dbra    %d2, 1b
9:  movem.l (%sp)+, %d2-%d4/%a2
    rts
