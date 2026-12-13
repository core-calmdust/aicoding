| PETTANTAN! (Mega Drive) — the mode select's hot loops in assembly (select.c): gcc's code for them (with the combine
| pass off, build.sh) cost the sheen alone ~100 lines a frame.
    .text
| void ms_comp(const u32 *src, u32 *dst, const u8 *m, u32 col, u16 stride): a tile's 8 rows with the dots of the
| masks m (one byte a row, stride bytes apart) in colour col (the index in every nibble): src & ~e | col & e
    .globl ms_comp
ms_comp:
    movem.l %d2-%d5/%a2-%a3, -(%sp)
    move.l  28(%sp), %a0
    move.l  32(%sp), %a1
    move.l  36(%sp), %a2
    move.l  40(%sp), %d3
    move.w  46(%sp), %d5
    lea     MS_EXP, %a3
    moveq   #7, %d4
1:  moveq   #0, %d0
    move.b  (%a2), %d0
    adda.w  %d5, %a2
    add.w   %d0, %d0
    add.w   %d0, %d0
    move.l  (%a3,%d0.w), %d1
    move.l  (%a0)+, %d2
    move.l  %d1, %d0
    not.l   %d0
    and.l   %d0, %d2
    and.l   %d3, %d1
    or.l    %d1, %d2
    move.l  %d2, (%a1)+
    dbra    %d4, 1b
    movem.l (%sp)+, %d2-%d5/%a2-%a3
    rts

| void lz_dec(const u16 *s, u16 *d, u16 n): word LZ (tools/modesel.js lz), n words out: a flag word for 16 items,
| 1 = a literal word, 0 = a word: offset - 1 (in words) << 4 | length - 2
    .globl lz_dec
lz_dec:
    movem.l %d2-%d4/%a2-%a3, -(%sp)
    move.l  24(%sp), %a0
    move.l  28(%sp), %a1
    moveq   #0, %d0
    move.w  34(%sp), %d0
    add.l   %d0, %d0
    lea     (%a1,%d0.l), %a2          | end
.Lflag:
    cmp.l   %a2, %a1
    bcc.s   .Ldone
    move.w  (%a0)+, %d2
    moveq   #15, %d3
.Litem:
    cmp.l   %a2, %a1
    bcc.s   .Ldone
    add.w   %d2, %d2
    bcc.s   .Lmatch
    move.w  (%a0)+, (%a1)+
    dbra    %d3, .Litem
    bra.s   .Lflag
.Lmatch:
    move.w  (%a0)+, %d0
    moveq   #15, %d4
    and.w   %d0, %d4
    addq.w  #1, %d4                   | length - 1 (dbra)
    lsr.w   #4, %d0
    add.w   %d0, %d0                  | (offset - 1) in bytes
    move.l  %a1, %a3
    suba.w  %d0, %a3
    subq.l  #2, %a3
2:  move.w  (%a3)+, (%a1)+
    dbra    %d4, 2b
    dbra    %d3, .Litem
    bra.s   .Lflag
.Ldone:
    movem.l (%sp)+, %d2-%d4/%a2-%a3
    rts
