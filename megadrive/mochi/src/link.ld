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
    . = ALIGN(2);
  } > rom
  /* the drum samples (one 32 KB Z80 bank): pinned to the last bank, so the code and data in front can grow up to it
     (as the tail of .text, a few bytes past a bank boundary pushed it on 32 KB and that much ROM was lost) */
  /* behind the samples, the bank's free tail: songs tools/music.js puts there (TAIL) when the ROM in front is full */
  .zbank 0x1F8000 : { *(.zbank) *(.ztail) } > rom
  ASSERT(ADDR(.zbank) >= ADDR(.text) + SIZEOF(.text), "ROM full: .text runs into the drum bank at 0x1F8000")
  __data_load = LOADADDR(.data);
  .data : { __data_start = .; *(.data .data.*) . = ALIGN(2); __data_end = .; } > ram AT > rom
  .bss (NOLOAD) : { __bss_start = .; *(.bss .bss.* COMMON) . = ALIGN(2); __bss_end = .; } > ram
  __rom_end = LOADADDR(.data) + SIZEOF(.data);
  /DISCARD/ : { *(.comment) *(.note*) *(.eh_frame*) }
}
