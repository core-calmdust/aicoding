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
    move.l  %d1, %d3          | divisor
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
