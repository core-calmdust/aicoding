#!/usr/bin/env python3
"""CALMDUST BIOS: the archive the core (arcade/retro/ng/ngcore.wasm, Geolith in AES mode) loads.
   mkbios.py bios.bin out.zip
   neo-epo.bin / neo-po.bin  the BIOS (128 KB; the same ROM for both regions), byte-swapped as the ROM chip holds it
   000-lo.lo                 the line table of the sprites' vertical shrink (the console's L0 ROM, 128 KB):
     256 tables of 256 bytes, one for each shrink value v (0-255). Shrunk to v, a 256-line half of a sprite shows
     v + 1 of its lines; the lines go in a fixed order as v grows, line n being the (bit-reversed n, its bits 3 and 7
     flipped)-th. The table for v lists the lines that show, top to bottom, then 0xFF. The second 64 KB repeats it."""
import sys, zipfile
b = bytearray(open(sys.argv[1], 'rb').read())
if len(b) > 0x20000: sys.exit('BIOS past 128 KB')
b += b'\xff' * (0x20000 - len(b))
b[0::2], b[1::2] = b[1::2], b[0::2]
rev = lambda x: int('{:08b}'.format(x)[::-1], 2)
order = [rev(i) ^ 0x88 for i in range(256)]
l0 = bytearray()
for v in range(256):
    rows = sorted(order[:v + 1]); l0 += bytes(rows) + b'\xff' * (256 - len(rows))
l0 = l0 + bytes(l0)
with zipfile.ZipFile(sys.argv[2], 'w', zipfile.ZIP_DEFLATED) as z:
    for name, data in (('neo-epo.bin', b), ('neo-po.bin', b), ('000-lo.lo', l0)):
        i = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16
        z.writestr(i, bytes(data))
