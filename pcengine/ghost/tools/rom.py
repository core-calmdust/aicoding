# join the code (the first 4 banks, 32 KB) and build/data.bin into the HuCARD image, padded to a size the console maps
# plainly (a power of two up to 1 MB, or 2.5 MB: the 20 Mbit card with its pages, tools/packall.py). python3 tools/rom.py code.pce out.pce
import sys
code = open(sys.argv[1], 'rb').read(); data = open(sys.argv[1].rsplit('/', 1)[0] + '/data.bin', 'rb').read()
cb = int(sys.argv[3]) if len(sys.argv) > 3 else 3
assert len(code) <= cb * 8192, 'code %d > %d banks' % (len(code), cb)
rom = code + b'\xff' * (cb * 8192 - len(code)) + data
n = 32768
while n < len(rom) and n < 0x100000: n *= 2
if len(rom) > 0x100000: n = 0x280000            # (past 8 Mbit: the 20 Mbit card, tools/packall.py)
assert len(rom) <= n, 'over 20 Mbit'
rom += b'\xff' * (n - len(rom))
open(sys.argv[2], 'wb').write(rom)
print('rom', len(rom))
