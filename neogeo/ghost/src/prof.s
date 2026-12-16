| GHOST TRAIN (NEOGEO) — a sampling profiler for PROF builds (tools/prof.sh): the LSPC timer fires every few lines and
| this counts the interrupted PC in 256-byte buckets from BASE (prof_h, read out of the work RAM by the runner; the work
| RAM is nearly full, so only the code's own stretch of the P ROM)
    .equ    NB, 1024
    .equ    BASE, 0xA0000
    .globl  rom_handler_Timer
    .globl  prof_h
    .globl  prof_init
    .text
rom_handler_Timer:
    move.w  #2, 0x3C000C            | ack
    move.l  %d0, -(%sp)
    move.l  6(%sp), %d0             | the PC (above SR, and d0 just pushed)
    sub.l   #BASE, %d0
    bcs.s   1f
    lsr.l   #8, %d0
    cmp.l   #NB, %d0
    bcc.s   1f
    add.l   %d0, %d0
    move.l  %a0, -(%sp)
    lea     prof_h, %a0
    addq.w  #1, (%a0, %d0.l)
    move.l  (%sp)+, %a0
1:  move.l  (%sp)+, %d0
    rte
| void prof_init(void): every 3 lines (384 dots a line), reloading itself
prof_init:
    move.w  #0, 0x3C0008            | REG_TIMERHIGH
    move.w  #384*3-1, 0x3C000A      | REG_TIMERLOW
    move.w  0x3C0006, %d0
    move.w  #0x00B0, %d0            | LSPCMODE: timer IRQ on, reload on write and at 0
    move.w  %d0, 0x3C0006
    move.w  #384*3-1, 0x3C000A
    rts
    .bss
    .even
prof_h: .space NB*2
