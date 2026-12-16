#!/bin/sh
# CALMDUST BIOS (NEOGEO AES) -> arcade/retro/ng/calmbios-aes.zip. Needs gcc-m68k-linux-gnu and python3 (apt).
set -e
cd "$(dirname "$0")"
B=${TMPDIR:-/tmp}/calmbios; mkdir -p $B
m68k-linux-gnu-gcc -m68000 -x assembler-with-cpp -c bios.S -o $B/bios.o
m68k-linux-gnu-ld -T bios.ld $B/bios.o -o $B/bios.elf
m68k-linux-gnu-objcopy -O binary -j .text $B/bios.elf $B/bios.bin
python3 mkbios.py $B/bios.bin ../../../arcade/retro/ng/calmbios-aes.zip
ls -l ../../../arcade/retro/ng/calmbios-aes.zip | awk '{print $5, $9}'
