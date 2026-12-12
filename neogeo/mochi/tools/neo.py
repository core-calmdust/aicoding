#!/usr/bin/env python3
"""Pack the ROM parts into a .neo file (the NeoSD container that Geolith and other emulators load).
   neo.py out.neo P S M V C [--name NAME --manu MANU --year Y --ngh N]
   P: 68000 program as the CPU sees it (big endian; written byte-swapped like a real P1 ROM image)
   C: sprite tiles already interleaved C1/C2 byte by byte."""
import struct, sys, argparse
a = argparse.ArgumentParser()
a.add_argument('out'); a.add_argument('p'); a.add_argument('s'); a.add_argument('m'); a.add_argument('v'); a.add_argument('c')
a.add_argument('--name', default=''); a.add_argument('--manu', default=''); a.add_argument('--year', type=int, default=2026)
a.add_argument('--ngh', type=lambda s: int(s, 0), default=0x1337); a.add_argument('--genre', type=int, default=2)
o = a.parse_args()
rd = lambda f: open(f, 'rb').read()
P = bytearray(rd(o.p)); P += b'\xff' * ((-len(P)) % 0x100000 if len(P) < 0x100000 else (-len(P)) % 0x80000)
P[0::2], P[1::2] = P[1::2], P[0::2]          # 68000 words -> the ROM chip's byte order
S, M, V, C = rd(o.s), rd(o.m), rd(o.v), rd(o.c)
h = bytearray(4096)
h[0:4] = b'NEO\x01'
struct.pack_into('<6I', h, 4, len(P), len(S), len(M), len(V), 0, len(C))
struct.pack_into('<4I', h, 28, o.year, o.genre, 0, o.ngh)
h[44:44 + 33] = o.name.encode()[:33].ljust(33, b'\0')
h[77:77 + 17] = o.manu.encode()[:17].ljust(17, b'\0')
open(o.out, 'wb').write(bytes(h) + bytes(P) + S + M + V + C)
