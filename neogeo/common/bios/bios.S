| CALMDUST BIOS — a small system ROM for the NEOGEO (AES), written for this project, for our own cartridges in the
| site's player (arcade/retro/ng). It does what those games need of a BIOS and no more: it sets the machine up, hands
| the vectors to the cartridge and enters the cartridge's USER routine as a console's BIOS would (request 0, then 2:
| the game), and gives the fixed entry points a cartridge may jump to (the V-blank while the BIOS is in charge,
| SYSTEM_RETURN, SYSTEM_IO, the faults). No logo, no menus, no memory-card manager, no coin handling (the games count
| their coins and keep their records themselves). Nothing of SNK's or of any other BIOS is in it.
|
| The ROM is 128 KB at 0xC00000 (bios.ld); build.sh assembles it and makes the archive the core loads.

    .equ    STACK_TOP, 0x10F300
    .equ    BIOS_SYSTEM_MODE, 0x10FD80
    .equ    BIOS_MVS_FLAG, 0x10FD82
    .equ    BIOS_COUNTRY_CODE, 0x10FD83
    .equ    BIOS_USER_REQUEST, 0x10FDAE
    .equ    BIOS_USER_MODE, 0x10FDAF
    .equ    STEP, 0x10FFF0              | (ours: how far the start has gone)
    .equ    CART_USER, 0x000122
    .equ    REG_WATCHDOG, 0x300001
    .equ    REG_VRAMADDR, 0x3C0000
    .equ    REG_VRAMRW, 0x3C0002
    .equ    REG_VRAMMOD, 0x3C0004
    .equ    REG_LSPCMODE, 0x3C0006
    .equ    REG_IRQACK, 0x3C000C
    .equ    REG_NOSHADOW, 0x3A0001
    .equ    REG_SWPROM, 0x3A0013        | the cartridge's vector table from now on
    .equ    REG_CRTFIX, 0x3A001B        | the fix layer's tiles from the cartridge
    .equ    REG_PALBANK1, 0x3A000F
    .equ    REG_PALBANK0, 0x3A001F
    .equ    PALRAM, 0x400000

    .section .text, "ax"
| ---- the 68000's vectors while the BIOS's are mapped (at reset) ----
vectors:
    .long   STACK_TOP
    .long   reset
    .rept   62
    .long   fault
    .endr

    .org    0x400
    .word   0
| ---- the fixed entry points (a jmp each, 6 bytes apart, from 0xC00402) ----
    jmp     reset.l                     | C00402 start
    jmp     fault.l                     | C00408 bus error
    jmp     fault.l                     | C0040E address error
    jmp     fault.l                     | C00414 illegal instruction
    jmp     fault.l                     | C0041A divide by zero, CHK, TRAPV, privilege
    jmp     fault.l                     | C00420 trace
    jmp     fault.l                     | C00426 line A / F
    jmp     fault.l                     | C0042C uninitialised interrupt
    jmp     fault.l                     | C00432 spurious interrupt
    jmp     int1.l                      | C00438 SYSTEM_INT1: the V-blank while the BIOS is in charge
    jmp     int2.l                      | C0043E SYSTEM_INT2: the timer while the BIOS is in charge
    jmp     sys_return.l                | C00444 SYSTEM_RETURN
    jmp     no_op.l                     | C0044A SYSTEM_IO (the games read their controls themselves)
    .rept   40                          | C00450 … the other calls: nothing to do here
    jmp     no_op.l
    .endr

| ---- start ----
reset:
    move.w  #0x2700, %sr
    lea     STACK_TOP, %sp
    move.b  %d0, REG_WATCHDOG
    move.w  #7, REG_IRQACK
    move.w  #0, REG_LSPCMODE            | the timer off
    move.b  %d0, REG_NOSHADOW
    move.b  %d0, REG_CRTFIX
    moveq   #0, %d1                     | zeros for the block clears (d1-d7, a0 is the pointer: 7 longs a move)
    moveq   #0, %d2
    moveq   #0, %d3
    moveq   #0, %d4
    moveq   #0, %d5
    moveq   #0, %d6
    moveq   #0, %d7
    lea     0x110000, %a0               | the BIOS's own RAM (0x10F300 up) zeroed; the game's part is the game's (its
    move.w  #(0x110000 - 0x10F300) / 28, %d0   | start-up zeroes its BSS)
1:  movem.l %d1-%d7, -(%a0)
    dbra    %d0, 1b
    move.b  %d0, REG_WATCHDOG
    move.b  %d0, REG_PALBANK1           | both palette banks black (8 KB each, from the top down)
    lea     PALRAM + 0x2000, %a0
    bsr.w   pal_clear
    move.b  %d0, REG_PALBANK0
    lea     PALRAM + 0x2000, %a0
    bsr.w   pal_clear
    move.w  #1, REG_VRAMMOD             | no sprites (every height 0: SCB3) and the fix layer blank; the rest of the VRAM
    lea     REG_VRAMRW, %a1             | is drawn only where those point, and the game fills it before it shows
    move.w  #0x8200, REG_VRAMADDR
    move.w  #0x200 / 8 - 1, %d0
2:  move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    dbra    %d0, 2b
    move.w  #0x7000, REG_VRAMADDR
    move.w  #0x500 / 8 - 1, %d0
3:  move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    move.w  %d1, (%a1)
    dbra    %d0, 3b
    move.b  #0, BIOS_MVS_FLAG           | a home console (AES)
    move.b  #0, BIOS_COUNTRY_CODE
    move.b  #0, BIOS_SYSTEM_MODE        | the BIOS is in charge
    move.b  #0, BIOS_USER_MODE
    move.b  %d0, REG_SWPROM             | the cartridge's vectors
    move.b  #0, STEP
    move.b  #0, BIOS_USER_REQUEST       | USER, request 0: initialise
    jmp     CART_USER.l

| ---- SYSTEM_RETURN: USER is done with a request ----
sys_return:
    move.w  #0x2700, %sr
    lea     STACK_TOP, %sp
    move.b  #0, BIOS_SYSTEM_MODE
    tst.b   STEP
    bne.s   1f
    move.b  #1, STEP
    move.b  #2, BIOS_USER_REQUEST       | then request 2: the game
    move.b  #2, BIOS_USER_MODE
    jmp     CART_USER.l
1:  bra     reset                       | (the game gave control back: start again)

pal_clear:                              | a0: the end of 8 KB to zero
    move.w  #0x2000 / 28 - 1, %d0
1:  movem.l %d1-%d7, -(%a0)
    dbra    %d0, 1b
    movem.l %d1-%d4, -(%a0)             | (8192 = 292 × 28 + 16)
    rts

int1:
    move.w  #4, REG_IRQACK
    move.b  %d0, REG_WATCHDOG
    rte
int2:
    move.w  #2, REG_IRQACK
    rte
no_op:
    rts
| a fault: the machine stops here and the watchdog starts it again
fault:
    move.w  #0x2700, %sr
1:  bra.s   1b
