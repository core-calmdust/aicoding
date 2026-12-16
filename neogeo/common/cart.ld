/* NEOGEO cartridge link (CALMDUST, written for this project). The 68000 sees the P ROM's first megabyte at 0 and its
   switchable second megabyte at 0x200000, the work RAM at 0x100000 (the BSS, then the initialised data; the stack comes down from 0x10F300; above it is
   the BIOS's). Order in P1: the start-up (crt0.S, at 0), the read-only data, the initialised data's ROM copy, the code.
   Files whose name has __bank in it put their read-only data in P2 (0x200000), the switchable bank. */
OUTPUT_FORMAT("elf32-m68k")
OUTPUT_ARCH(m68k)
ENTRY(_start)
MEMORY {
  P1  (rx) : ORIGIN = 0x000000, LENGTH = 0x100000
  P2  (r)  : ORIGIN = 0x200000, LENGTH = 0x100000
  RAM (rw) : ORIGIN = 0x100000, LENGTH = 0x00F300
}
SECTIONS {
  .boot : { KEEP(*crt0.o(.text.boot)) } > P1
  .rodata : { *(EXCLUDE_FILE(*__bank*) .rodata EXCLUDE_FILE(*__bank*) .rodata.*) . = ALIGN(4); } > P1
  .bss (NOLOAD) : { __bss_start = .; *(.bss .bss.*) *(COMMON) . = ALIGN(4); __bss_end = .; } > RAM
  .data : { __data_start = .; *(.data .data.*) . = ALIGN(4); __data_end = .; } > RAM AT > P1
  __data_load = LOADADDR(.data);
  .text : { *(.text.startup .text.startup.*) *(.text .text.*) } > P1
  .bank : { *__bank*(.rodata .rodata.*) } > P2
  /DISCARD/ : { *(.comment) *(.note*) *(.eh_frame) *(.init) *(.fini) }
}
