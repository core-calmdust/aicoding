| GHOST TRAIN (NEOGEO) — the two calls every screen makes hundreds of times a frame, by hand (spr.c has the rest).
| gcc's code for them (with the flags the Mega Drive game needs, build.sh) cost 3-4 times this. The layouts are spr.h's
| SprCol (16 bytes: e.l, t0.w, x.w, y.w, n.b, fl.b, pal.b, pad) and gfx.h's NgFrame (12: c0.w nc.b idx.b ox.w oy.w w.w
| h.w) and NgCol (10: dx.w dy.w n.w e.l).
    .equ    MAXC, 248               | MAX_COLS (spr.h)
    .text

| void spr_frame(u16 f, s16 x, s16 y, u8 fl) / spr_frame_pal(..., u8 pal): a frame's columns into the list
    .globl  spr_frame
spr_frame:
    moveq   #0, %d1                 | pal
    move.b  19(%sp), %d0            | fl
    bne.s   1f
    tst.b   cu_on
    beq.s   fast
1:  clr.l   -(%sp)                  | mirrored or with a cut-out: spr.c, with pal 0
    move.l  20(%sp), -(%sp)
    move.l  20(%sp), -(%sp)
    move.l  20(%sp), -(%sp)
    move.l  20(%sp), -(%sp)
    jsr     spr_frame_slow
    lea     20(%sp), %sp
    rts
    .globl  spr_frame_pal
spr_frame_pal:
    move.b  23(%sp), %d1
    tst.b   19(%sp)
    bne.s   2f
    tst.b   cu_on
    beq.s   fast
2:  jmp     spr_frame_slow          | (same arguments)
fast:                               | d1 = pal
    movem.l %d2-%d6/%a2-%a3, -(%sp) | (the arguments are now 28 further)
    moveq   #0, %d0
    move.w  34(%sp), %d0            | f
    move.l  %d0, %d2
    add.l   %d0, %d0
    add.l   %d2, %d0
    add.l   %d0, %d0
    add.l   %d0, %d0                | f * 12
    lea     NG_FRAME, %a0
    add.l   %d0, %a0
    moveq   #0, %d0
    move.w  (%a0), %d0              | c0
    move.l  %d0, %d2
    add.l   %d0, %d0
    add.l   %d0, %d0
    add.l   %d2, %d0
    add.l   %d0, %d0                | c0 * 10
    lea     NG_COL, %a1
    add.l   %d0, %a1
    moveq   #0, %d4
    move.b  2(%a0), %d4             | nc
    beq.w   9f
    subq.w  #1, %d4
    move.w  38(%sp), %d2
    add.w   4(%a0), %d2
    add.w   spr_dx, %d2             | x
    move.w  42(%sp), %d3
    add.w   6(%a0), %d3
    add.w   spr_dy, %d3             | y
    move.l  spr_cols, %a2
    lea     MAXC*16(%a2), %a3       | the end of the list
    moveq   #0, %d0
    move.w  spr_ncol, %d0
    lsl.l   #4, %d0
    add.l   %d0, %a2
3:  move.w  (%a1)+, %d0
    add.w   %d2, %d0                | sx
    move.w  %d0, %d6
    add.w   #15, %d6
    cmp.w   #335, %d6
    bcc.s   5f                      | (u16)(sx + 15) >= 335: off the sides
    move.w  (%a1)+, %d5
    add.w   %d3, %d5                | sy
    cmp.w   #224, %d5
    bge.s   6f                      | below
    move.w  (%a1)+, %d6
    lsl.w   #4, %d6
    add.w   %d5, %d6
    ble.s   7f                      | above
    cmp.l   %a3, %a2
    beq.s   8f                      | the list is full
    move.l  (%a1)+, (%a2)+          | e
    addq.l  #2, %a2                 | (t0)
    move.w  %d0, (%a2)+             | x
    move.w  %d5, (%a2)+             | y
    move.b  -5(%a1), (%a2)+         | n
    clr.b   (%a2)+                  | fl
    move.b  %d1, (%a2)+             | pal
    addq.l  #3, %a2
    dbra    %d4, 3b
    bra.s   8f
5:  addq.l  #8, %a1
    dbra    %d4, 3b
    bra.s   8f
6:  addq.l  #6, %a1
    dbra    %d4, 3b
    bra.s   8f
7:  addq.l  #4, %a1
    dbra    %d4, 3b
8:  move.l  %a2, %d0
    sub.l   spr_cols, %d0
    lsr.l   #4, %d0
    move.w  %d0, spr_ncol
9:  movem.l (%sp)+, %d2-%d6/%a2-%a3
    rts

| void spr_tile(u16 tile, s16 x, s16 y, u8 pal): one 16x16 tile
    .globl  spr_tile
spr_tile:
    move.w  10(%sp), %d0
    add.w   spr_dx, %d0             | x
    move.w  %d0, %d1
    add.w   #15, %d1
    cmp.w   #335, %d1
    bcc.s   1f
    move.w  14(%sp), %d1
    add.w   spr_dy, %d1             | y
    cmp.w   #-15, %d1
    blt.s   1f
    cmp.w   #224, %d1
    bge.s   1f
    move.l  %d2, -(%sp)
    moveq   #0, %d2
    move.w  spr_ncol, %d2
    cmp.w   #MAXC, %d2
    bcc.s   2f
    addq.w  #1, spr_ncol
    lsl.l   #4, %d2
    move.l  spr_cols, %a0
    add.l   %d2, %a0
    clr.l   (%a0)+                  | e = NULL
    move.w  10(%sp), (%a0)+         | t0
    move.w  %d0, (%a0)+
    move.w  %d1, (%a0)+
    move.w  #0x0100, (%a0)+         | n 1, fl 0
    move.b  23(%sp), (%a0)          | pal
2:  move.l  (%sp)+, %d2
1:  rts

| void spr_put(const SprCol *cols, u16 n, u16 m): the V-blank's half of spr_upload (spr.c). One pass over the list
| from the front: a column's tiles into SCB1 where they differ from the frame before (spr_ce/spr_ck: its entries and its
| n/fl/pal/pad long), then its y and size (SCB3) and x (SCB4); then size 0 for sprites n..m-1 that the last list had.
| Column i is sprite SPR_TOP - i. (The front goes first: when a screen holds so many sprites that the work runs past the
| V-blank, what is still being written is the still layers at the back, not the things that move — between.c.)
    .equ    SPRTOP, 380
    .globl  spr_put
spr_put:
    movem.l %d2-%d7/%a2-%a6, -(%sp) | (the arguments are now 44 further)
    move.l  48(%sp), %a0            | cols
    move.w  54(%sp), %d6            | n
    lea     0x3C0000, %a4           | REG_VRAMADDR
    lea     2(%a4), %a3             | REG_VRAMRW
    move.w  #1, 4(%a4)              | REG_VRAMMOD
    move.l  60(%sp), %a5            | the list's PutCtx: top.w pad.w ce.l ck.l cp.l
    move.l  4(%a5), %a1
    move.l  8(%a5), %a2
    move.l  12(%a5), %a6
    move.w  (%a5), %d2
    lsl.w   #6, %d2                 | SCB1 of the column's sprite
    move.w  (%a5), %d7
    add.w   #0x8200, %d7            | its SCB3 (SCB4: + 0x200)
    subq.w  #1, %d6
    bmi     20f
1:  move.l  (%a0), %d0              | e, or 0x80000000 | t0 for one tile
    bne     2f
    move.w  4(%a0), %d0
    bset    #31, %d0
2:  move.l  10(%a0), %d1            | n, fl, pal, pad
    cmp.l   (%a1), %d0
    bne     3f
    cmp.l   (%a2), %d1
    bne     3f
    move.l  6(%a0), %d0             | the same column: where it is, if it moved
    cmp.l   (%a6), %d0
    beq     19f
    bra     9f
3:  btst    #7, 11(%a0)             | a zoomed column (spr_frame_zoom: fl bit 7, its shrink in pal and pad)?
    bne     30f
    move.l  %d0, (%a1)
    move.l  %d1, (%a2)
    move.w  %d7, %d0                | SCB2: full size (the sprite may have held a zoomed column)
    sub.w   #0x200, %d0
    move.w  %d0, (%a4)
    move.w  #0x0FFF, (%a3)
    move.w  %d2, (%a4)
    tst.l   (%a0)
    bne     4f
    move.w  4(%a0), (%a3)           | one tile in palette pal
    moveq   #0, %d0
    move.b  12(%a0), %d0
    lsl.w   #8, %d0
    move.w  %d0, (%a3)
    bra     9f
4:  move.l  (%a0), %a5
    moveq   #0, %d3
    move.b  10(%a0), %d3
    subq.w  #1, %d3                 | n - 1
    move.b  11(%a0), %d4            | fl (high byte), pal (low byte)
    lsl.w   #8, %d4
    move.b  12(%a0), %d4
    tst.w   %d4
    bne     5f
6:  move.w  (%a5)+, (%a3)           | plain: the entries as they are
    move.w  (%a5)+, (%a3)
    dbra    %d3, 6b
    bra     9f
5:  moveq   #0, %d5
    move.b  %d4, %d5                | pal
    lsl.w   #8, %d5                 | palw
    move.w  #0xFFFF, %d1            | andm
    tst.b   %d4
    beq     7f
    move.w  #0x00FF, %d1
7:  lsr.w   #8, %d4
    and.w   #3, %d4                 | orm = the mirror bits
    btst    #1, %d4
    beq     8f
    move.w  %d3, %d0                | upside down: the column's entries from the last
    lsl.w   #2, %d0
    add.w   %d0, %a5
10: move.w  (%a5), (%a3)
    move.w  2(%a5), %d0
    and.w   %d1, %d0
    or.w    %d5, %d0
    eor.w   %d4, %d0
    move.w  %d0, (%a3)
    subq.l  #4, %a5
    dbra    %d3, 10b
    bra     9f
8:  move.w  (%a5)+, (%a3)
    move.w  (%a5)+, %d0
    and.w   %d1, %d0
    or.w    %d5, %d0
    eor.w   %d4, %d0
    move.w  %d0, (%a3)
    dbra    %d3, 8b
    bra     9f
30: move.l  %d1, (%a2)
    move.w  %d7, %d1                | SCB2 = h << 8 | v
    sub.w   #0x200, %d1
    move.w  %d1, (%a4)
    move.w  12(%a0), %d1            | (pal, pad) = (v, h)
    ror.w   #8, %d1
    move.w  %d1, (%a3)
    cmp.l   (%a1), %d0
    beq     9f                      | the same column at another size: its tiles are there
    move.l  %d0, (%a1)
    move.w  %d2, (%a4)              | its tiles, and the slots past them blanked up to 16 (the chip reads them as it shrinks)
    move.l  (%a0), %a5
    moveq   #0, %d3
    move.b  10(%a0), %d3
    moveq   #16, %d4
    sub.w   %d3, %d4                | 16 - n
    subq.w  #1, %d3
31: move.w  (%a5)+, (%a3)
    move.w  (%a5)+, (%a3)
    dbra    %d3, 31b
    subq.w  #1, %d4
    bmi     9f
32: clr.w   (%a3)
    clr.w   (%a3)
    dbra    %d4, 32b
9:  move.l  6(%a0), (%a6)          | (x, y: spr_cp)
    move.w  %d7, (%a4)              | y, size
    move.w  #496, %d0
    sub.w   8(%a0), %d0
    and.w   #511, %d0
    lsl.w   #7, %d0
    or.b    10(%a0), %d0
    move.w  %d0, (%a3)
    move.w  %d7, %d0                | x
    add.w   #0x200, %d0
    move.w  %d0, (%a4)
    move.w  6(%a0), %d0
    and.w   #511, %d0
    lsl.w   #7, %d0
    move.w  %d0, (%a3)
19: addq.l  #4, %a1
    addq.l  #4, %a2
    addq.l  #4, %a6
    lea     16(%a0), %a0
    sub.w   #64, %d2
    subq.w  #1, %d7
    dbra    %d6, 1b
20: move.w  58(%sp), %d6            | m
    move.w  54(%sp), %d0            | n
    sub.w   %d0, %d6                | m - n sprites to hide: SPRTOP + 1 - m .. SPRTOP - n
    ble     22f
    move.l  60(%sp), %a5
    move.w  (%a5), %d0
    add.w   #0x8200+1, %d0
    sub.w   58(%sp), %d0
    move.w  %d0, (%a4)
    subq.w  #1, %d6
    move.w  %d6, %d0
21: clr.w   (%a3)
    dbra    %d6, 21b
23: move.l  #-1, (%a2)+             | (their columns n..m-1 forgotten: shown again, they are written whole)
    dbra    %d0, 23b
22: movem.l (%sp)+, %d2-%d7/%a2-%a6
    rts

| void lay_put(const LyP *p, const LyQ *q, u16 qn): the layers' half of the V-blank (layer.c). SCB3 of sprites 1..84 (four
| layers; the fifth, the rails, at RAIL0)
| (slot word cs + the layer's y word), SCB4 (from slot 0's word, 16 px a slot, back 21 columns where the strip's left
| column is), then the queued columns (LyQ: e.l, a.w, n-1.w; 8 bytes). LyP: cs.l y7.w xw.w d.w pad.w (12 bytes).
    .globl  lay_put
    .equ    RAIL0, 133              | SPR_RAIL0 (spr.h)
lay_put:
    movem.l %d2-%d4/%a2-%a4, -(%sp) | (arguments 28 further)
    lea     0x3C0000, %a2
    lea     2(%a2), %a3
    move.w  #1, 4(%a2)
    move.l  28(%sp), %a4
    move.w  #0x8201, (%a2)
    moveq   #4, %d3
1:  tst.w   %d3
    bne.s   11f
    move.w  #0x8200+RAIL0, (%a2)    | (the rails: past the backdrop's movers)
11: move.l  (%a4), %a0
    move.w  4(%a4), %d1
    moveq   #20, %d0
2:  move.w  (%a0)+, %d2
    add.w   %d1, %d2
    move.w  %d2, (%a3)
    dbra    %d0, 2b
    lea     12(%a4), %a4
    dbra    %d3, 1b
    move.l  28(%sp), %a4
    move.w  #0x8401, (%a2)
    moveq   #4, %d3
    move.w  #0x800, %d4
3:  tst.w   %d3
    bne.s   12f
    move.w  #0x8400+RAIL0, (%a2)
12: move.w  6(%a4), %d1
    moveq   #20, %d0
    sub.w   8(%a4), %d0             | 20 - d slots before the wrap, then d
    bmi.s   6f
4:  move.w  %d1, (%a3)
    add.w   %d4, %d1
    dbra    %d0, 4b
6:  sub.w   #0xA800, %d1            | (21 columns: 336 px)
    move.w  8(%a4), %d0
    subq.w  #1, %d0
    bmi.s   7f
5:  move.w  %d1, (%a3)
    add.w   %d4, %d1
    dbra    %d0, 5b
7:  lea     12(%a4), %a4
    dbra    %d3, 3b
    move.l  32(%sp), %a1
    move.w  38(%sp), %d2
    subq.w  #1, %d2
    bmi.s   9f
8:  move.l  (%a1)+, %a0
    move.w  (%a1)+, (%a2)
    move.w  (%a1)+, %d0
10: move.w  (%a0)+, (%a3)
    move.w  (%a0)+, (%a3)
    dbra    %d0, 10b
    dbra    %d2, 8b
9:  movem.l (%sp)+, %d2-%d4/%a2-%a4
    rts


| u16 dk_stamp(u16 *acc, u16 *T, u16 n, u16 nmax, const u8 *p, s16 c0, s16 r0, u16 byte): the dark's light stamps
| (dark.c): add a stamp (p: rows of dr.b dc.b k.b then k levels) at cell c0, r0 into the sum acc (24 rows of 40, u16;
| or u8 saturating at 255 when byte), listing each cell it first touches in T (n so far, at most nmax). The new n.
    .globl  dk_stamp
dk_stamp:
    movem.l %d2-%d7/%a2-%a5, -(%sp) | (arguments 44 further)
    move.l  44(%sp), %a1            | acc
    move.l  48(%sp), %a2            | T
    move.w  54(%sp), %d1            | n
    move.w  58(%sp), %d2            | nmax
    move.l  60(%sp), %a0            | p
    move.w  66(%sp), %d3            | c0
    move.w  70(%sp), %d4            | r0
    move.w  %d1, %d0
    add.w   %d0, %d0
    lea     0(%a2,%d0.w), %a5       | T + n
    moveq   #0, %d5
    move.b  (%a0)+, %d5             | rows
    beq     9f
    tst.w   74(%sp)
    bne     20f
1:  move.b  (%a0)+, %d6             | r = r0 + dr
    ext.w   %d6
    add.w   %d4, %d6
    move.b  (%a0)+, %d7             | c = c0 + dc
    ext.w   %d7
    add.w   %d3, %d7
    moveq   #0, %d0
    move.b  (%a0)+, %d0             | k
    lea     0(%a0,%d0.w), %a3       | the row's end
    cmp.w   #24, %d6
    bcc.s   8f                      | (r < 0 or r >= 24)
    tst.w   %d7
    bpl.s   2f
    sub.w   %d7, %a0                | c < 0: skip -c
    add.w   %d7, %d0
    moveq   #0, %d7
2:  move.w  %d7, %a4
    add.w   %d0, %a4
    cmp.w   #40, %a4
    ble.s   3f
    moveq   #40, %d0                | c + k > 40: k = 40 - c
    sub.w   %d7, %d0
3:  tst.w   %d0
    ble.s   8f
    move.w  %d6, %a4                | i = r * 40 + c
    add.w   %d6, %d6
    add.w   %d6, %d6
    add.w   %a4, %d6
    lsl.w   #3, %d6
    add.w   %d6, %d7
    move.w  %d7, %d6
    add.w   %d6, %d6
    lea     0(%a1,%d6.w), %a4       | acc + i
    subq.w  #1, %d0
4:  moveq   #0, %d6
    move.b  (%a0)+, %d6
    beq.s   6f
    tst.w   (%a4)
    bne.s   5f
    cmp.w   %d2, %d1
    bcc.s   5f
    move.w  %d7, (%a5)+
    addq.w  #1, %d1
5:  add.w   %d6, (%a4)
6:  addq.l  #2, %a4
    addq.w  #1, %d7
    dbra    %d0, 4b
8:  move.l  %a3, %a0
    subq.w  #1, %d5
    bne.s   1b
9:  move.w  %d1, %d0
    movem.l (%sp)+, %d2-%d7/%a2-%a5
    rts
| the same into a byte sum
20: move.b  (%a0)+, %d6
    ext.w   %d6
    add.w   %d4, %d6
    move.b  (%a0)+, %d7
    ext.w   %d7
    add.w   %d3, %d7
    moveq   #0, %d0
    move.b  (%a0)+, %d0
    lea     0(%a0,%d0.w), %a3
    cmp.w   #24, %d6
    bcc.s   28f
    tst.w   %d7
    bpl.s   22f
    sub.w   %d7, %a0
    add.w   %d7, %d0
    moveq   #0, %d7
22: move.w  %d7, %a4
    add.w   %d0, %a4
    cmp.w   #40, %a4
    ble.s   23f
    moveq   #40, %d0
    sub.w   %d7, %d0
23: tst.w   %d0
    ble.s   28f
    move.w  %d6, %a4
    add.w   %d6, %d6
    add.w   %d6, %d6
    add.w   %a4, %d6
    lsl.w   #3, %d6
    add.w   %d6, %d7
    lea     0(%a1,%d7.w), %a4       | acc + i (bytes)
    subq.w  #1, %d0
24: move.b  (%a0)+, %d6
    beq.s   26f
    tst.b   (%a4)
    bne.s   25f
    cmp.w   %d2, %d1
    bcc.s   25f
    move.w  %d7, (%a5)+
    addq.w  #1, %d1
25: add.b   %d6, (%a4)
    bcc.s   26f
    st      (%a4)
26: addq.l  #1, %a4
    addq.w  #1, %d7
    dbra    %d0, 24b
28: move.l  %a3, %a0
    subq.w  #1, %d5
    bne.s   20b
    bra.s   9b

| u16 dk_levels(const u16 *T, u16 n, u16 *acc, const u8 *S0, const u8 *LV, u8 *lv, FixQ *q, u16 mode,
|               const u16 *FIX_DARK): the dark's cells (dark.c dark_end) T[0..n): their level LV[acc + S0 (at most 255)]
| (mode 0, then acc cleared; mode 2 the same for the cells T, T + 1 … and acc kept), or for the cells the last frame
| lit, LV[S0] where acc is 0 (mode 1). Each that differs from lv goes in lv and, as its fix cell's address and tile,
| in the queue q. The number queued.
    .globl  dk_levels
dk_levels:
    movem.l %d2-%d5/%a2-%a6, -(%sp) | (arguments 40 further)
    move.l  40(%sp), %a0            | T
    move.w  46(%sp), %d0            | n
    move.l  48(%sp), %a1            | acc
    move.l  52(%sp), %a2            | S0
    move.l  56(%sp), %a3            | LV
    move.l  60(%sp), %a4            | lv
    move.l  64(%sp), %a5            | q
    move.l  72(%sp), %a6            | FIX_DARK
    move.l  %a5, %d5
    subq.w  #1, %d0
    bmi.w   9f
    move.w  70(%sp), %d1
    beq.s   1f
    subq.w  #1, %d1
    beq.w   10f
    subq.w  #1, %d1
    bne.w   40f                     | mode 3
    move.l  %a0, %d1                | mode 2: T is the first cell's number, the cells one after another
    bra.w   30f
1:  move.w  (%a0)+, %d1             | i
    moveq   #0, %d2
    move.b  0(%a2,%d1.w), %d2
    move.w  %d1, %d3
    add.w   %d3, %d3
    add.w   0(%a1,%d3.w), %d2
    clr.w   0(%a1,%d3.w)
    cmp.w   #255, %d2
    bls.s   2f
    move.w  #255, %d2
2:  move.b  0(%a3,%d2.w), %d4
    cmp.b   0(%a4,%d1.w), %d4
    beq.s   3f
    move.b  %d4, 0(%a4,%d1.w)
    move.w  %d1, %d3                | the fix cell: 0x7004 + 32 c + r = 0x7004 + 32 i - 1279 r, r = i * 1639 >> 16
    mulu.w  #1639, %d3
    swap    %d3
    mulu.w  #1279, %d3
    move.w  %d1, %d2
    lsl.w   #5, %d2
    sub.w   %d3, %d2
    add.w   #0x7004, %d2
    move.w  %d2, (%a5)+
    moveq   #0, %d2
    move.b  %d4, %d2
    add.w   %d2, %d2
    move.w  0(%a6,%d2.w), (%a5)+
3:  dbra    %d0, 1b
9:  move.l  %a5, %d0
    sub.l   %d5, %d0
    lsr.w   #2, %d0
    movem.l (%sp)+, %d2-%d5/%a2-%a6
    rts
40: move.w  (%a0)+, %d1             | mode 3: as mode 0, acc kept (dark.c dark_mid)
    moveq   #0, %d2
    move.b  0(%a2,%d1.w), %d2
    move.w  %d1, %d3
    add.w   %d3, %d3
    add.w   0(%a1,%d3.w), %d2
    cmp.w   #255, %d2
    bls.s   42f
    move.w  #255, %d2
42: move.b  0(%a3,%d2.w), %d4
    cmp.b   0(%a4,%d1.w), %d4
    beq.s   43f
    move.b  %d4, 0(%a4,%d1.w)
    move.w  %d1, %d3
    mulu.w  #1639, %d3
    swap    %d3
    mulu.w  #1279, %d3
    move.w  %d1, %d2
    lsl.w   #5, %d2
    sub.w   %d3, %d2
    add.w   #0x7004, %d2
    move.w  %d2, (%a5)+
    moveq   #0, %d2
    move.b  %d4, %d2
    add.w   %d2, %d2
    move.w  0(%a6,%d2.w), (%a5)+
43: dbra    %d0, 40b
    bra.w   9b
10: move.w  (%a0)+, %d1
    move.w  %d1, %d3
    add.w   %d3, %d3
    tst.w   0(%a1,%d3.w)
    bne.s   13f
    moveq   #0, %d2
    move.b  0(%a2,%d1.w), %d2
    move.b  0(%a3,%d2.w), %d4
    cmp.b   0(%a4,%d1.w), %d4
    beq.s   13f
    move.b  %d4, 0(%a4,%d1.w)
    move.w  %d1, %d3                | the fix cell: 0x7004 + 32 c + r = 0x7004 + 32 i - 1279 r, r = i * 1639 >> 16
    mulu.w  #1639, %d3
    swap    %d3
    mulu.w  #1279, %d3
    move.w  %d1, %d2
    lsl.w   #5, %d2
    sub.w   %d3, %d2
    add.w   #0x7004, %d2
    move.w  %d2, (%a5)+
    moveq   #0, %d2
    move.b  %d4, %d2
    add.w   %d2, %d2
    move.w  0(%a6,%d2.w), (%a5)+
13: dbra    %d0, 10b
    bra.w   9b
| mode 2: as 0, the sums left as they are
30: moveq   #0, %d2
    move.b  0(%a2,%d1.w), %d2
    move.w  %d1, %d3
    add.w   %d3, %d3
    add.w   0(%a1,%d3.w), %d2
    cmp.w   #255, %d2
    bls.s   32f
    move.w  #255, %d2
32: move.b  0(%a3,%d2.w), %d4
    cmp.b   0(%a4,%d1.w), %d4
    beq.s   33f
    move.b  %d4, 0(%a4,%d1.w)
    move.w  %d1, %d3                | the fix cell: 0x7004 + 32 c + r = 0x7004 + 32 i - 1279 r, r = i * 1639 >> 16
    mulu.w  #1639, %d3
    swap    %d3
    mulu.w  #1279, %d3
    move.w  %d1, %d2
    lsl.w   #5, %d2
    sub.w   %d3, %d2
    add.w   #0x7004, %d2
    move.w  %d2, (%a5)+
    moveq   #0, %d2
    move.b  %d4, %d2
    add.w   %d2, %d2
    move.w  0(%a6,%d2.w), (%a5)+
33: addq.w  #1, %d1
    dbra    %d0, 30b
    bra.w   9b

| void scr_pic_f(const ScFrame *F, const ScCol *cols, s16 x, s16 y): a front screen's picture into the sprite list
| (scr.c scr_pic, without the HUD to hide): only its columns on the screen; ScFrame { dx, nc, c }, ScCol { dy, n, e, hv },
| SprCol { e, t0, x, y, n, fl, pal, pad, pad2 } (pad2: the column's id in the table)
    .globl  scr_pic_f
scr_pic_f:
    movem.l %d2-%d7/%a2-%a4, -(%sp) | (the arguments are now 36 further)
    move.l  40(%sp), %a0            | F
    move.l  44(%sp), %a2            | the columns' table
    move.w  50(%sp), %d1            | x
    add.w   (%a0), %d1              | + dx
    add.w   spr_dx, %d1
    move.w  54(%sp), %d2            | y
    add.w   spr_dy, %d2
    move.w  2(%a0), %d3             | nc
    move.l  4(%a0), %a1             | its column ids
    cmp.w   #-16, %d1
    bgt.s   1f
    move.w  %d1, %d4                | wholly left of the screen: skip (-x) >> 4 columns
    neg.w   %d4
    lsr.w   #4, %d4
    cmp.w   %d3, %d4
    bcc     9f
    sub.w   %d4, %d3
    move.w  %d4, %d5
    lsl.w   #4, %d5
    add.w   %d5, %d1
    add.w   %d4, %d4
    adda.w  %d4, %a1
1:  cmp.w   #320, %d1
    bge     9f
    move.w  #335, %d4               | at most ceil((320 - x) / 16) columns
    sub.w   %d1, %d4
    lsr.w   #4, %d4
    cmp.w   %d4, %d3
    bls.s   2f
    move.w  %d4, %d3
2:  move.w  spr_ncol, %d6
    move.l  spr_cols, %a3
    move.w  %d6, %d7
    lsl.w   #4, %d7
    lea     0(%a3,%d7.w), %a3
    subq.w  #1, %d3
    bmi.s   8f
3:  moveq   #0, %d0
    move.w  (%a1)+, %d0             | the column's id (0: an empty one)
    beq.s   5f
    move.w  %d0, %d7                | (kept in pad2: scr_cov finds the column's halves by it)
    move.l  %d0, %d4                | × 12
    add.l   %d4, %d4
    add.l   %d0, %d4
    lsl.l   #2, %d4
    lea     0(%a2,%d4.l), %a4
    move.w  (%a4), %d5              | its top on the screen
    add.w   %d2, %d5
    cmp.w   #224, %d5
    bge.s   5f
    move.w  2(%a4), %d4             | n tiles
    move.w  %d4, %d0
    lsl.w   #4, %d0
    add.w   %d5, %d0
    ble.s   5f
    cmp.w   #227, %d6               | (MAX_COLS)
    bcc.s   8f
    move.l  4(%a4), (%a3)+          | e
    clr.w   (%a3)+                  | t0
    move.w  %d1, (%a3)+             | x
    move.w  %d5, (%a3)+             | y
    move.b  %d4, (%a3)+             | n
    clr.b   (%a3)+                  | fl
    clr.w   (%a3)+                  | pal, pad
    move.w  %d7, (%a3)+             | pad2: the column's id
    addq.w  #1, %d6
5:  add.w   #16, %d1
    dbra    %d3, 3b
8:  move.w  %d6, spr_ncol
9:  movem.l (%sp)+, %d2-%d7/%a2-%a4
    rts

| void scr_cov(SprCol *o, u16 n, const ScCol *cols): the HUD's fix cells (hud_cov, 4 rows of 5 bytes: rows 0, 1 and
| 26, 27) that n columns of screen pictures hide (scr.c). A column's halves (ScCol hv: first, last drawn row from dy,
| 255 none) each meet the cells x / 8 .. (x + 7) / 8 of a row where the rows they span reach it: the top bar's rows at
| 0 and 8; the bottom bar's at 216 and 224 (8 px further down than on the screen: the browser's bar is under the ride,
| and only what is drawn over it hides it). The column's id in pad2 gives way to the cells it hides: 0x8000 | bits
| r * 3 + k (row r, cell x / 8 + k), for scr_cov2 to hide them again when the column is kept for a later list
    .macro  COVBIT r
    sub.w   %a4, %d6                | (the cell - x / 8: 0..2)
    add.w   #\r*3, %d6
    cmp.w   #8, %d6
    bcc.s   10f
    bset    %d6, 15(%a0)
    bra.s   11f
10: bset    %d6, 14(%a0)            | (bit mod 8: bits 8-11 in the high byte)
11:
    .endm
    .macro  COVROW y0, off, r
    cmp.w   #\y0+7, %d4
    bgt.s   1f
    cmp.w   #\y0, %d5
    blt.s   1f
    move.w  %d0, %d6
    lsr.w   #3, %d6
    bset    %d0, \off(%a3,%d6.w)
    move.w  %d0, %d6
    COVBIT  \r
    cmp.w   %d0, %d1
    beq.s   1f
    move.w  %d1, %d6
    lsr.w   #3, %d6
    bset    %d1, \off(%a3,%d6.w)
    move.w  %d1, %d6
    COVBIT  \r
1:
    .endm
    .macro  COVHALF h
    moveq   #0, %d4
    move.b  8+\h*2(%a1), %d4        | the half's first drawn row
    cmp.w   #255, %d4
    beq     2f
    moveq   #0, %d5
    move.b  9+\h*2(%a1), %d5        | its last
    move.w  %d3, %d0                | cx
    .if \h
    addq.w  #8, %d0
    .endif
    cmp.w   #-8, %d0
    ble     2f
    cmp.w   #320, %d0
    bge     2f
    add.w   %d2, %d4                | top, bottom on the screen
    add.w   %d2, %d5
    move.w  %d0, %d1
    addq.w  #7, %d1
    asr.w   #3, %d1                 | k1 = (cx + 7) / 8, at most 39
    cmp.w   #39, %d1
    ble.s   3f
    moveq   #39, %d1
3:  tst.w   %d0                     | k0 = cx / 8, at least 0
    bpl.s   4f
    moveq   #0, %d0
4:  asr.w   #3, %d0
    COVROW  0, 0, 0
    COVROW  8, 5, 1
    COVROW  216, 10, 2
    COVROW  224, 15, 3
2:
    .endm
    .lcomm  cov_last, 8             | the last column worked out: id, y, x & 7, 0x8000 | its cells (x 0..296: none cut off)
    .globl  scr_cov
scr_cov:
    movem.l %d2-%d7/%a2-%a5, -(%sp) | (the arguments are now 40 further)
    move.l  44(%sp), %a0            | o
    move.w  50(%sp), %d7            | n
    move.l  52(%sp), %a2            | the columns' table
    lea     hud_cov, %a3
    subq.w  #1, %d7
    bmi     9f
5:  moveq   #0, %d0
    move.w  14(%a0), %d0            | the column's id
    move.w  #0x8000, 14(%a0)        | (none hidden yet)
    move.w  8(%a0), %d2             | y
    cmp.w   #16, %d2
    blt.s   6f
    moveq   #0, %d1
    move.b  10(%a0), %d1            | n tiles
    lsl.w   #4, %d1
    add.w   %d2, %d1
    cmp.w   #216, %d1
    ble     8f                      | (not near a bar)
6:  move.w  6(%a0), %d3             | x
    cmp.w   #296, %d3               | the same column as the last at the same height and x & 7 (a row of them: the ground)?
    bhi.s   7f                      | (unsigned: x < 0 too)
    move.w  %d3, %d1
    and.w   #7, %d1
    lea     cov_last, %a1
    cmp.w   (%a1)+, %d0
    bne.s   7f
    cmp.w   (%a1)+, %d2
    bne.s   7f
    cmp.w   (%a1)+, %d1
    bne.s   7f
    move.w  (%a1), %d0
    move.w  %d0, 14(%a0)
    asr.w   #3, %d3
    bsr     cov_apply
    bra     8f
7:  move.w  %d0, %a5                | (the id, for cov_last)
    move.l  %d0, %d1                | its halves: the id × 12
    add.l   %d1, %d1
    add.l   %d0, %d1
    lsl.l   #2, %d1
    lea     0(%a2,%d1.l), %a1
    move.w  %d3, %d6
    asr.w   #3, %d6
    movea.w %d6, %a4                | x / 8
    COVHALF 0
    COVHALF 1
    cmp.w   #296, %d3
    bhi.s   8f
    lea     cov_last, %a1
    move.w  %a5, (%a1)+
    move.w  %d2, (%a1)+
    move.w  %d3, %d1
    and.w   #7, %d1
    move.w  %d1, (%a1)+
    move.w  14(%a0), (%a1)
8:  lea     16(%a0), %a0
    dbra    %d7, 5b
9:  movem.l (%sp)+, %d2-%d7/%a2-%a5
    rts

| cov_apply: the cells of bits d0 (r * 3 + k: row r, cell d3 + k) into hud_cov (a3); d1, d2 used
    .macro  COV2 r, k
    btst    #\r*3+\k, %d0
    beq.s   1f
    move.w  %d3, %d1
    .if \k
    addq.w  #\k, %d1
    .endif
    bmi.s   1f
    cmp.w   #39, %d1
    bgt.s   1f
    move.w  %d1, %d2
    lsr.w   #3, %d2
    bset    %d1, \r*5(%a3,%d2.w)
1:
    .endm
    .macro  COV2ROW r
    move.w  %d0, %d1
    and.w   #7<<(\r*3), %d1
    beq.s   2f
    COV2    \r, 0
    COV2    \r, 1
    COV2    \r, 2
2:
    .endm
cov_apply:
    COV2ROW 0
    COV2ROW 1
    COV2ROW 2
    COV2ROW 3
    rts

| void scr_cov2(const SprCol *o, u16 n): the cells that n columns kept from an earlier list hide (scr_cov left them in pad2)
    .globl  scr_cov2
scr_cov2:
    movem.l %d2-%d4/%a3, -(%sp)     | (the arguments are now 16 further)
    move.l  20(%sp), %a0            | o
    move.w  26(%sp), %d4            | n
    lea     hud_cov, %a3
    subq.w  #1, %d4
    bmi     9f
5:  move.w  14(%a0), %d0            | 0x8000 | the cells it hides
    cmp.w   #0x8000, %d0
    beq     8f
    move.w  6(%a0), %d3
    asr.w   #3, %d3                 | x / 8
    bsr     cov_apply
8:  lea     16(%a0), %a0
    dbra    %d4, 5b
9:  movem.l (%sp)+, %d2-%d4/%a3
    rts
