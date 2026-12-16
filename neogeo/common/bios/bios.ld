/* CALMDUST BIOS: 128 KB at 0xC00000 */
OUTPUT_FORMAT("elf32-m68k")
OUTPUT_ARCH(m68k)
SECTIONS {
  . = 0xC00000;
  .text : { *(.text) }
  /DISCARD/ : { *(.comment) *(.note*) *(.data) *(.bss) }
}
