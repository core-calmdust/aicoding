/* PETTANTAN! (Mega Drive) linker script: ROM from 0, work RAM at 0xFF0000 */
OUTPUT_ARCH(m68k)
ENTRY(_start)
MEMORY { rom (rx) : ORIGIN = 0x000000, LENGTH = 4M  ram (rwx) : ORIGIN = 0xFF0000, LENGTH = 0xFE00 }
SECTIONS {
  .text : {
    KEEP(*(.text.vectors))
    . = 0x100;
    KEEP(*(.text.header))
    . = 0x200;
    *(.text .text.*)
    *(.rodata .rodata.*)
    *(.zbank)
    . = ALIGN(2);
  } > rom
  __data_load = LOADADDR(.data);
  .data : { __data_start = .; *(.data .data.*) . = ALIGN(2); __data_end = .; } > ram AT > rom
  .bss (NOLOAD) : { __bss_start = .; *(.bss .bss.* COMMON) . = ALIGN(2); __bss_end = .; } > ram
  __rom_end = LOADADDR(.data) + SIZEOF(.data);
  /DISCARD/ : { *(.comment) *(.note*) *(.eh_frame*) }
}
