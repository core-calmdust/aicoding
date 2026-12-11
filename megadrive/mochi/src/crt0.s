| PETTANTAN! (Mega Drive / Genesis) — vectors, ROM header and start-up.
| No SGDK and no GPL code: this is the whole runtime under the game's C code.

    .section .text.vectors, "ax"
    .globl _start
    .long   0x00FFFE00              | initial SSP (top of work RAM, below the 512-byte top we keep free)
    .long   _start                  | reset PC
    .rept 23
    .long   _exc                    | bus error .. spurious (2-24)
    .endr
    .long   _exc                    | level 1
    .long   _extint                 | level 2: external (pad port)
    .long   _exc                    | level 3
    .long   _hint                   | level 4: H-blank
    .long   _exc                    | level 5
    .long   _vint                   | level 6: V-blank
    .long   _exc                    | level 7
    .rept 32
    .long   _exc                    | TRAP #0-15 and reserved
    .endr

    .section .text.header, "ax"
    .ascii  "SEGA MEGA DRIVE "                                  | 0x100 system type
    .ascii  "(C)CALM 2026.DEC"                                  | 0x110 copyright / date
    .ascii  "PETTANTAN! DANGO COLLECTOR                      "  | 0x120 domestic name (48)
    .ascii  "PETTANTAN! DANGO COLLECTOR                      "  | 0x150 overseas name (48)
    .ascii  "GM 00000000-00"                                    | 0x180 serial / version
    .word   0x0000                                              | 0x18E checksum (filled by tools/fixrom.js)
    .ascii  "J               "                                  | 0x190 I/O: 3-button pad
    .long   0x00000000, 0x003FFFFF                              | 0x1A0 ROM start / end (fixed by fixrom)
    .long   0x00FF0000, 0x00FFFFFF                              | 0x1A8 RAM
    .ascii  "RA"                                                | 0x1B0 SRAM present
    .byte   0xF8, 0x20                                          | backed-up, odd bytes
    .long   0x00200001, 0x002003FF                              | 0x1B4 SRAM start / end
    .ascii  "            "                                      | 0x1BC modem
    .ascii  "                                        "          | 0x1C8 notes
    .ascii  "JUE             "                                  | 0x1F0 regions

    .text
_start:
    move.w  #0x2700, %sr
    | TMSS: say SEGA when the console asks
    move.b  0xA10001, %d0
    andi.b  #0x0F, %d0
    beq.s   1f
    move.l  #0x53454741, 0xA14000
1:
    | clear work RAM (except the top 512 bytes, the stack lives there)
    lea     0xFF0000, %a0
    move.w  #(0xFE00/4)-1, %d0
    moveq   #0, %d1
2:  move.l  %d1, (%a0)+
    dbra    %d0, 2b
    lea     0x00FFFE00, %sp
    | copy .data from ROM to RAM
    lea     __data_load, %a0
    lea     __data_start, %a1
    lea     __data_end, %a2
3:  cmpa.l  %a2, %a1
    bcc.s   4f
    move.b  (%a0)+, (%a1)+
    bra.s   3b
4:
    jsr     main
5:  bra.s   5b

_exc:
    move.w  #0x2700, %sr
    jsr     crash
6:  bra.s   6b

_extint:
    rte

| H-int: a sampling profiler for PROF test builds (main.c turns it on with reg 10 = 3: a sample every 4 lines);
| counts the interrupted PC in 1024 buckets of 128 bytes from PROF_BASE, in the free tail of big_ram.
    .set PROF_BASE, 0
_hint:
    movem.l %d0/%a0, -(%sp)
    .ifdef PROFLATE
    move.w  hbuf_n, %d0                 | PROFLATE: keep this frame's samples; main.c counts them only if the frame ran late
    cmp.w   #128, %d0
    bcc.s   7f
    addq.w  #1, hbuf_n
    lsl.w   #2, %d0
    lea     big_ram+35200, %a0
    move.l  10(%sp), (%a0,%d0.w)
    bra.s   7f
    .endif
    move.l  10(%sp), %d0
    sub.l   #PROF_BASE, %d0
    lsr.l   #7, %d0
    cmp.l   #1024, %d0
    bcc.s   7f
    add.l   %d0, %d0
    lea     big_ram+36192, %a0
    addq.w  #1, (%a0,%d0.l)
7:  movem.l (%sp)+, %d0/%a0
    rte

_vint:
    movem.l %d0-%d7/%a0-%a6, -(%sp)
    jsr     vint
    movem.l (%sp)+, %d0-%d7/%a0-%a6
    rte
