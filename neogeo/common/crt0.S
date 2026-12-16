| NEOGEO cartridge start-up (CALMDUST, written for this project from the console's documented interface: the 68000's
| vector table, the cartridge header the BIOS reads at $100, the USER entry and its requests, the BIOS's RAM flags).
| Shared by the NEOGEO games here (neogeo/mochi, neogeo/ghost); linked first, at address 0 (neogeo/common/cart.ld).
|
| The game gives: main(), rom_callback_VBlank() (called from the V-blank, after the IRQ is acknowledged and the
| watchdog kicked) and, if it wants one, rom_handler_Timer (the LSPC timer's interrupt, an rte routine; the default
| here acknowledges and returns). Assembled with the C preprocessor, given NG_NGH (the cartridge's NGH number) and
| NG_NAME (the soft-DIP name, a string of 16 characters): gcc -x assembler-with-cpp -DNG_NGH=0x0451 -DNG_NAME='"…"'.
|
| Under any BIOS (ours, arcade/retro/ng: neogeo/common/bios; or a console's own) the cartridge follows the usual
| protocol: USER is entered with BIOS_USER_REQUEST 0 (initialise: nothing to do, back to the BIOS) and 2 or 3 (the
| game: the C runtime is set up and main() runs, never to return). While the BIOS is in charge (BIOS_SYSTEM_MODE
| bit 7 clear) the V-blank goes to the BIOS's own handler.

    .equ    BIOS_SYSTEM_MODE, 0x10FD80
    .equ    BIOS_USER_REQUEST, 0x10FDAE
    .equ    BIOS_USER_MODE, 0x10FDAF
    .equ    SYSTEM_INT1, 0xC00438
    .equ    SYSTEM_RETURN, 0xC00444
    .equ    SYSTEM_IO, 0xC0044A
    .equ    REG_IRQACK, 0x3C000C
    .equ    REG_WATCHDOG, 0x300001
    .equ    STACK_TOP, 0x10F300

    .section .text.boot, "ax"
    .globl  _start
_start:
| ---- the 68000's vectors (64 longs). Faults go to the BIOS's handlers at their fixed addresses ----
    .long   STACK_TOP               | 0  initial SSP
    .long   0xC00402                | 1  initial PC (the BIOS's start)
    .long   0xC00408                | 2  bus error
    .long   0xC0040E                | 3  address error
    .long   0xC00414                | 4  illegal instruction
    .long   0xC0041A                | 5  divide by zero
    .long   0xC0041A                | 6  CHK
    .long   0xC0041A                | 7  TRAPV
    .long   0xC0041A                | 8  privilege
    .long   0xC00420                | 9  trace
    .long   0xC00426                | 10 line A
    .long   0xC00426                | 11 line F
    .fill   3, 4, 0xFFFFFFFF        | 12-14
    .long   0xC0042C                | 15 uninitialised interrupt
    .fill   8, 4, 0xFFFFFFFF        | 16-23
    .long   0xC00432                | 24 spurious interrupt
    .long   vblank                  | 25 level 1: the V-blank
    .long   rom_handler_Timer       | 26 level 2: the LSPC timer
    .long   irq_rte                 | 27 level 3: the cold-boot interrupt (unused)
    .fill   4, 4, 0                 | 28-31 levels 4-7 (not wired)
    .fill   16, 4, 0xFFFFFFFF       | 32-47 TRAP #n
    .fill   16, 4, 0xFFFFFFFF       | 48-63

| ---- the cartridge header ($100) ----
    .ascii  "NEO-GEO"
    .byte   0                       | (format 0)
    .word   NG_NGH                  | $108 the NGH number
    .long   0x00100000              | $10A the program's size
    .long   0x00100000              | $10E MVS backup RAM: where (none kept: size 0)
    .word   0                       | $112 its size
    .byte   2                       | $114 eye-catcher: none (the game shows its own logo)
    .byte   0                       | $115 the eye-catcher's first sprite tile
    .long   softdip, softdip, softdip | $116 the soft-DIP tables (Japan, USA, Europe: one for all)
    jmp     user.l                  | $122 USER
    jmp     no_op.l                 | $128 PLAYER_START
    jmp     no_op.l                 | $12E DEMO_END
    jmp     no_op.l                 | $134 COIN_SOUND
    .fill   0x182 - 0x13A, 1, 0xFF
    .long   scode                   | $182 the security code (every cartridge carries these 61 words for the BIOS)
scode:
    .word   0x7600, 0x4A6D, 0x0A14, 0x6600, 0x003C, 0x206D, 0x0A04, 0x3E2D
    .word   0x0A08, 0x13C0, 0x0030, 0x0001, 0x3210, 0x0C01, 0x00FF, 0x671A
    .word   0x3028, 0x0002, 0xB02D, 0x0ACE, 0x6610, 0x3028, 0x0004, 0xB02D
    .word   0x0ACF, 0x6606, 0xB22D, 0x0AD0, 0x6708, 0x5088, 0x51CF, 0xFFD4
    .word   0x3607, 0x4E75, 0x206D, 0x0A04, 0x3E2D, 0x0A08, 0x3210, 0xE049
    .word   0x0C01, 0x00FF, 0x671A, 0x3010, 0xB02D, 0x0ACE, 0x6612, 0x3028
    .word   0x0002, 0xE048, 0xB02D, 0x0ACF, 0x6606, 0xB22D, 0x0AD0, 0x6708
    .word   0x5888, 0x51CF, 0xFFD8, 0x3607, 0x4E75

| ---- the soft-DIP table: the game's name (16 characters), no time or count settings, no option settings ----
softdip:
    .ascii  NG_NAME
    .fill   6, 1, 0xFF
    .fill   10, 1, 0
    .even

| ---- USER: the BIOS's requests ----
user:
    cmp.b   #2, BIOS_USER_REQUEST
    bcc.s   game
    jmp     SYSTEM_RETURN.l         | 0 initialise, 1 eye-catcher: nothing to do
game:
    move.w  #0x2700, %sr
    lea     STACK_TOP, %sp
    move.b  %d0, REG_WATCHDOG
    lea     __bss_start, %a1        | the C runtime: zero the BSS (32 bytes a move from the top, then the longs left),
    lea     __bss_end, %a0          | copy the initialised data from the ROM
    moveq   #0, %d0
    moveq   #0, %d1
    moveq   #0, %d2
    moveq   #0, %d3
    moveq   #0, %d4
    moveq   #0, %d5
    moveq   #0, %d6
    moveq   #0, %d7
    lea     32(%a1), %a2
1:  cmp.l   %a2, %a0
    bcs.s   5f
    movem.l %d0-%d7, -(%a0)
    bra.s   1b
5:  cmp.l   %a1, %a0
    bls.s   2f
    clr.l   -(%a0)
    bra.s   5b
2:  lea     __data_load, %a0
    lea     __data_start, %a1
    lea     __data_end, %a2
3:  cmp.l   %a2, %a1
    bcc.s   4f
    move.w  (%a0)+, (%a1)+
    bra.s   3b
4:  move.b  #0x80, BIOS_SYSTEM_MODE    | the game is in charge: the V-blank is ours
    move.b  #2, BIOS_USER_MODE         | (playing)
    move.w  #7, REG_IRQACK
    move.w  #0x2000, %sr
    jsr     main
    jmp     SYSTEM_RETURN.l

| ---- the V-blank ----
vblank:
    btst    #7, BIOS_SYSTEM_MODE
    bne.s   1f
    jmp     SYSTEM_INT1.l
1:  move.w  #4, REG_IRQACK
    move.b  %d0, REG_WATCHDOG
    movem.l %d0-%d7/%a0-%a6, -(%sp)
    jsr     rom_callback_VBlank
    jsr     SYSTEM_IO.l
    movem.l (%sp)+, %d0-%d7/%a0-%a6
    rte

| ---- the LSPC timer (the game may give its own) ----
    .weak   rom_handler_Timer
rom_handler_Timer:
    move.w  #2, REG_IRQACK
irq_rte:
    rte

no_op:
    rts
