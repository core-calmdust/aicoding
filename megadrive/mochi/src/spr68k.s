| PETTANTAN! (Mega Drive) — spr_frame in assembly: the hot path of the sprite table (see spr.c).
| gcc spent ~2500 cycles a call here (u8/s16 mixing, the flags tested per part); this is ~400 + ~150 a part.
| u8 spr_frame(u16 f, s16 x, s16 y, u8 flags): a frame of SPR_FRAMES with its top-left at x,y.
| SprFrame { u16 p0; u8 n; s8 ox, oy; u8 w, h; u8 tiles; }   SprPart { u16 t; u8 w, h, pal; s8 dx, dy; pad }
| PETTANTAN! (Mega Drive) — spr_frame in assembly: the hot path of the sprite table (see spr.c).
| gcc spent ~2500 cycles a call here (u8/s16 mixing, the flags tested per part); this is ~450 + ~180 a part.
| u8 spr_frame(u16 f, s16 x, s16 y, u8 flags): a frame of SPR_FRAMES with its top-left at x,y.
| spr.h calls spr_frame_r with the arguments in d0-d3 (and every register but sp clobbered), which spares the
| pushes and the register saves (~250 cycles a call); spr_frame is the same with the C calling convention.
| SprFrame { u16 p0; u8 n; s8 ox, oy; u8 w, h; u8 tiles; }   SprPart { u16 t; u8 w, h, pal; s8 dx, dy; u8 sz }
    .text
    .globl spr_frame, spr_frame_r
spr_frame:
    movem.l %d2-%d7/%a2-%a4, -(%sp)
    move.w  42(%sp), %d0
    move.w  46(%sp), %d1
    move.w  50(%sp), %d2
    move.b  55(%sp), %d3
    bsr.s   spr_frame_r
    movem.l (%sp)+, %d2-%d7/%a2-%a4
    rts
FATAB:   | flags 0..7 (H, V, priority) -> the attribute bits
    .word   0x0000, 0x0800, 0x1000, 0x1800, 0x8000, 0x8800, 0x9000, 0x9800
| in: d0.w f (< 4096: f*8 stays a positive word), d1.w x, d2.w y, d3.b flags; out: d0 = 1 drawn, 0 off screen
spr_frame_r:
    move.w  %d0, %d7
    and.w   #7, %d3
    add.w   %d3, %d3
    move.w  FATAB(%pc,%d3.w), %d5       | fa: priority / mirror bits
    move.w  %d2, %d3
    move.w  %d1, %d2
    lsl.w   #3, %d0
    lea     SPR_FRAMES, %a4
    adda.w  %d0, %a4                    | a4 = F
    move.b  3(%a4), %d0
    ext.w   %d0
    add.w   %d0, %d2
    add.w   spr_dx, %d2                 | bx
    cmp.w   #320, %d2
    bge     .Lret0
    move.b  4(%a4), %d0
    ext.w   %d0
    add.w   %d0, %d3
    add.w   spr_dy, %d3                 | by
    cmp.w   #224, %d3
    bge     .Lret0
    moveq   #0, %d0
    move.b  5(%a4), %d0                 | fw
    move.w  %d0, %a2
    add.w   %d2, %d0
    ble     .Lret0
    moveq   #0, %d0
    move.b  6(%a4), %d0                 | fh
    move.w  %d0, %a3
    add.w   %d3, %d0
    ble     .Lret0
    add.w   %d7, %d7                    | f*2
    lea     fc_v, %a1
    move.w  0(%a1,%d7.w), %d4           | v
    bne.s   1f
    lsr.w   #1, %d7
    move.l  %d7, -(%sp)                 | not in VRAM: spr_load(f) allocates and queues the tiles
    jsr     spr_load
    addq.l  #4, %sp
    move.w  %d0, %d4
    beq     .Lret0
    add.w   %d7, %d7
1:  lea     fc_t, %a1
    move.w  now, 0(%a1,%d7.w)
    move.w  (%a4), %d0
    lsl.w   #3, %d0
    lea     SPR_PARTS, %a0
    adda.w  %d0, %a0                    | a0 = first part (p0 < 4096)
    sub.w   (%a0), %d4                  | tb = v - p->t
| the fast way, for a frame wholly on screen (no part to cull), not upside down, with room for all its parts: each
| part is 14 instructions (the general loop below is ~25, for its culling and both mirrors)
    tst.w   %d2
    blt     .Lslow
    move.w  %a2, %d0
    add.w   %d2, %d0
    cmp.w   #320, %d0
    bgt     .Lslow
    tst.w   %d3
    blt     .Lslow
    move.w  %a3, %d0
    add.w   %d3, %d0
    cmp.w   #224, %d0
    bgt     .Lslow
    btst    #12, %d5
    bne     .Lslow
    moveq   #0, %d7
    move.b  2(%a4), %d7
    beq     .Lret1
    moveq   #0, %d6
    move.b  nspr, %d6
    move.w  %d6, %d0
    add.w   %d7, %d0
    cmp.w   #80, %d0
    bhi     .Lslow
    subq.w  #1, %d7
    move.w  %d6, %d0
    lsl.w   #3, %d0
    lea     sat, %a1
    adda.w  %d0, %a1
    add.w   #128, %d3
    add.w   #128, %d2
    btst    #11, %d5
    bne.s   .Lfh
.Lf:
    move.b  6(%a0), %d1
    ext.w   %d1
    add.w   %d3, %d1
    move.w  %d1, (%a1)+                 | y
    move.b  7(%a0), (%a1)+              | the size nibbles
    addq.b  #1, %d6
    move.b  %d6, (%a1)+                 | the link
    moveq   #0, %d1
    move.b  4(%a0), %d1
    ror.w   #3, %d1
    or.w    %d5, %d1
    add.w   (%a0), %d1
    add.w   %d4, %d1
    move.w  %d1, (%a1)+                 | attribute
    move.b  5(%a0), %d0
    ext.w   %d0
    add.w   %d2, %d0
    move.w  %d0, (%a1)+                 | x
    addq.l  #8, %a0
    dbra    %d7, .Lf
    move.b  %d6, nspr
    moveq   #1, %d0
    rts
.Lfh:                                   | mirrored: from the right edge, x = edge - dx - pw
    add.w   %a2, %d2
.Lh:
    move.b  6(%a0), %d1
    ext.w   %d1
    add.w   %d3, %d1
    move.w  %d1, (%a1)+
    move.b  7(%a0), (%a1)+
    addq.b  #1, %d6
    move.b  %d6, (%a1)+
    moveq   #0, %d1
    move.b  4(%a0), %d1
    ror.w   #3, %d1
    or.w    %d5, %d1
    add.w   (%a0), %d1
    add.w   %d4, %d1
    move.w  %d1, (%a1)+
    moveq   #0, %d1
    move.b  2(%a0), %d1
    lsl.w   #3, %d1                     | pw
    move.b  5(%a0), %d0
    ext.w   %d0
    add.w   %d1, %d0
    neg.w   %d0
    add.w   %d2, %d0
    move.w  %d0, (%a1)+
    addq.l  #8, %a0
    dbra    %d7, .Lh
    move.b  %d6, nspr
    moveq   #1, %d0
    rts
.Lslow:
    add.w   #128, %d2
    add.w   #128, %d3
    btst    #11, %d5                    | a2 = the edge the parts count from (mirrored: the right edge)
    bne.s   5f
    sub.l   %a2, %a2
5:  add.w   %d2, %a2
    btst    #12, %d5
    bne.s   6f
    sub.l   %a3, %a3
6:  add.w   %d3, %a3
    moveq   #0, %d7
    move.b  2(%a4), %d7
    beq     .Lret1
    subq.w  #1, %d7
    moveq   #0, %d6
    move.b  nspr, %d6
    move.w  %d6, %d0
    lsl.w   #3, %d0
    lea     sat, %a1
    adda.w  %d0, %a1                    | a1 = the next table entry
.Lp:
    cmp.b   #80, %d6
    bcc     .Ldone
    moveq   #0, %d2
    move.b  2(%a0), %d2
    lsl.w   #3, %d2                     | pw
    moveq   #0, %d3
    move.b  3(%a0), %d3
    lsl.w   #3, %d3                     | ph
    move.b  5(%a0), %d0
    ext.w   %d0
    btst    #11, %d5
    beq.s   7f
    neg.w   %d0
    sub.w   %d2, %d0
7:  add.w   %a2, %d0                    | sx
    move.b  6(%a0), %d1
    ext.w   %d1
    btst    #12, %d5
    beq.s   8f
    neg.w   %d1
    sub.w   %d3, %d1
8:  add.w   %a3, %d1                    | sy
    cmp.w   #448, %d0
    bge.s   .Lnext
    cmp.w   #352, %d1
    bge.s   .Lnext
    add.w   %d0, %d2
    cmp.w   #128, %d2
    ble.s   .Lnext
    add.w   %d1, %d3
    cmp.w   #128, %d3
    ble.s   .Lnext
    move.w  %d1, (%a1)
    move.b  7(%a0), 2(%a1)              | the size nibbles
    move.b  %d6, %d1
    addq.b  #1, %d1
    move.b  %d1, 3(%a1)                 | the link: the next entry (spr_end ends the list)
    moveq   #0, %d1
    move.b  4(%a0), %d1
    ror.w   #3, %d1                     | pal << 13
    or.w    %d5, %d1
    add.w   (%a0), %d1
    add.w   %d4, %d1                    | + tb + t (< 2048: no carry into the flag bits)
    move.w  %d1, 4(%a1)
    move.w  %d0, 6(%a1)
    addq.l  #8, %a1
    addq.b  #1, %d6
.Lnext:
    addq.l  #8, %a0
    dbra    %d7, .Lp
.Ldone:
    move.b  %d6, nspr
.Lret1:
    moveq   #1, %d0
    rts
.Lret0:
    moveq   #0, %d0
    rts

| void draw_fx_s(Fx *f, Fx *end): the dust, sparks, soup and leaves as 8×8 sprites (draw.c draw_fx, ~2× gcc's loop).
| Fx { u8 k, c; s16 t; s32 x, y, vx, vy; s16 ph } (22 bytes). fx_at[] (draw.c, per level): 0-1 dust ('8' 'E'), 2-3 sparks
| ('7' 'l'), 6-7 soup ('r' 'q'), 8-14 the leaves by c (blow puts the leaf's number there). A leaf's vx points at its path
| (s16 dx, dy per frame of age): its place is x, y plus the entry t back.
    .globl draw_fx_s
draw_fx_s:
    movem.l %d2-%d7/%a2-%a4, -(%sp)
    move.l  40(%sp), %a0
    move.l  44(%sp), %a1
    lea     fx_at, %a3
    moveq   #0, %d7
    move.b  nspr, %d7
    move.w  %d7, %d0
    lsl.w   #3, %d0
    lea     sat, %a2
    adda.w  %d0, %a2
    move.w  spr_dx, %d5
    add.w   #128, %d5
    move.w  spr_dy, %d6
    add.w   #128, %d6
.Lfx:
    cmp.l   %a1, %a0
    bcc     .Lfxend
    cmp.b   #76, %d7
    bcc     .Lfxend
    move.w  2(%a0), %d0                 | t
    ble     .Lfxnext
    moveq   #0, %d1
    move.b  (%a0), %d1                  | k
    cmp.b   #2, %d1
    beq.s   .Lleaf
    move.w  %d0, %d2                    | which of the two colours
    tst.b   %d1
    bne.s   1f
    moveq   #0, %d2                     | dust: t > 8
    cmp.w   #8, %d0
    ble.s   2f
    moveq   #1, %d2
    bra.s   2f
1:  lsr.w   #1, %d2                     | sparks: t & 2
    cmp.b   #1, %d1
    beq.s   3f
    lsr.w   #1, %d2                     | soup: t & 4
3:  and.w   #1, %d2
2:  add.w   %d1, %d1
    add.w   %d1, %d2
    add.w   %d2, %d2
    move.w  0(%a3,%d2.w), %d3           | attribute
    move.l  4(%a0), %d0
    move.l  8(%a0), %d1
    bra.s   .Lfxput
.Lleaf:
    cmp.w   #6, %d0                     | fading: every other frame
    bge.s   1f
    btst    #0, %d0
    bne.s   .Lfxnext
1:  move.l  12(%a0), %a4
    move.w  %d0, %d2
    add.w   %d2, %d2
    add.w   %d2, %d2
    suba.w  %d2, %a4                    | the path entry t back
    moveq   #0, %d2
    move.b  1(%a0), %d2
    add.w   %d2, %d2
    move.w  16(%a3,%d2.w), %d3
    btst    #1, %d0
    beq.s   2f
    sub.w   #15, %d3                    | the other turn of the leaf
2:  move.w  (%a4), %d0
    ext.l   %d0
    add.l   4(%a0), %d0
    cmp.l   #81920, %d0                 | wrapX: a leaf is never a screen away
    bcs.s   3f
    tst.l   %d0
    bpl.s   4f
    add.l   #81920, %d0
    bra.s   3f
4:  sub.l   #81920, %d0
3:  move.w  2(%a4), %d1
    ext.l   %d1
    add.l   8(%a0), %d1
.Lfxput:
    asr.l   #8, %d0
    add.w   %d5, %d0                    | hx
    cmp.w   #120, %d0
    ble.s   .Lfxnext
    cmp.w   #448, %d0
    bge.s   .Lfxnext
    asr.l   #8, %d1
    add.w   %d6, %d1                    | hy
    cmp.w   #120, %d1
    ble.s   .Lfxnext
    cmp.w   #352, %d1
    bge.s   .Lfxnext
    addq.w  #1, %d7
    move.w  %d1, (%a2)+
    move.w  %d7, (%a2)+                 | size 0 (8×8), the link
    move.w  %d3, (%a2)+
    move.w  %d0, (%a2)+
.Lfxnext:
    lea     22(%a0), %a0
    bra     .Lfx
.Lfxend:
    move.b  %d7, nspr
    movem.l (%sp)+, %d2-%d7/%a2-%a4
    rts
