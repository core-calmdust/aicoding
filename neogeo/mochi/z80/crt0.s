;;; PETTANTAN! (NEOGEO) — the Z80's start-up and its command latch (the driver itself is z80/snd.c).
;;; The 68000 sends one-byte commands through the sound latch; each raises an NMI, which puts the byte in a 256-byte
;;; ring (0xF800) and answers on the reply latch with a counter (0x80 | n mod 128), so the 68000 knows it was taken.
        .module crt0
        .globl  _main
        .globl  _y_port, _y_addr, _tick_pend
        .globl  l__INITIALIZER, s__INITIALIZER, s__INITIALIZED

        .area   _HEADER (ABS)
        .org    0x0000
        di
        jp      init

        ;; IRQ (mode 1): the YM2610's timer A, 60 times a second. Only counts the tick (_tick_pend) for the main loop,
        ;; so a tick that runs long is caught up rather than lost. Writing the flag reset moves the chip's address
        ;; latch: put back the one the main loop last chose (_y_port, _y_addr), and leave the chip not busy, in case
        ;; the main loop was between an address and its data.
        .org    0x0038
        push    af
        push    bc
2$:     in      a, (0x04)
        rlca
        jr      c, 2$
        ld      a, #0x27
        out     (0x04), a
        ld      a, #0x15
        out     (0x05), a
        ld      a, (_y_port)
        ld      c, a
        ld      a, (_y_addr)
        out     (c), a
3$:     in      a, (0x04)
        rlca
        jr      c, 3$
        push    hl
        ld      hl, #_tick_pend
        inc     (hl)
        pop     hl
        pop     bc
        pop     af
        ei
        reti

        .org    0x0066                  ; NMI: a command from the 68000
        push    af
        push    hl
        in      a, (0x00)
        ld      hl, #0xF900
        ld      l, (hl)                 ; the ring's write index
        ld      h, #0xF8
        ld      (hl), a
        inc     l
        ld      a, l
        ld      (0xF900), a
        ld      a, (0xF901)
        inc     a
        and     #0x7F
        ld      (0xF901), a
        or      #0x80
        out     (0x0C), a
        pop     hl
        pop     af
        retn

        .org    0x0100
init:
        ld      sp, #0x0000
        im      1
        ;; NEO-ZMC: the windows above 0x8000 show the ROM in order (0xC000-0xF7FF stay that way; the driver
        ;; switches 0x8000-0xBFFF to each song's bank)
        ld      bc, #0x020B
        in      a, (c)
        ld      bc, #0x060A
        in      a, (c)
        ld      bc, #0x0E09
        in      a, (c)
        ld      bc, #0x1E08
        in      a, (c)
        ;; RAM: clear, then the initialised data
        ld      hl, #0xF800
        ld      de, #0xF801
        ld      bc, #0x07FF
        ld      (hl), #0
        ldir
        ld      bc, #l__INITIALIZER
        ld      a, b
        or      a, c
        jr      z, 1$
        ld      de, #s__INITIALIZED
        ld      hl, #s__INITIALIZER
        ldir
1$:
        jp      _main

        .area   _HOME
        .area   _CODE
        .area   _INITIALIZER
        .area   _GSINIT
        .area   _GSFINAL
        .area   _DATA
        .area   _INITIALIZED
        .area   _BSEG
        .area   _BSS
        .area   _HEAP
