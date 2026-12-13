# PETTANTAN! (Mega Drive): reads what a tools/perf.sh run left in the SRAM file (odd bytes; see main.c TESTPLAN / PROF).
import glob, subprocess, sys, collections, os
mode = sys.argv[1]; base = int(sys.argv[2], 16); sh = int(sys.argv[3])
elf = os.path.join(os.path.dirname(__file__), '..', 'build', 'rom.elf')
d = open(glob.glob('/tmp/mdt/.mednafen/sav/pf*.sav')[0], 'rb').read(); g = lambda i: d[i * 2 + 1]
print('vblank work ends at line %d (224 = its start), past the blank %d times' % (g(96) << 8 | g(97), g(98) << 8 | g(99)))
print('average lines of work per frame (VBTEST, from the blank):', g(100) << 8 | g(101))
print('lines per frame (VBTEST):', ' '.join('%s %.1f' % (n, (g(102 + j * 2) << 8 | g(103 + j * 2)) / 10) for j, n in enumerate(['step', 'draw', 'vblank dma', 'vblank map', 'sound'])))
if mode == 'late' and g(330) != 255: print('sound, lines x10 per frame (SNDPROF):', ' '.join('%s %d' % (n, g(330 + j * 2) << 8 | g(331 + j * 2)) for j, n in enumerate(['music', 'sfx', 'fm_calc', 'fm_out', 'flush', 'psg'])))
if mode == 'late' and g(300) != 255: print('YM writes (BUSTEST): most in a frame %d, average %d; Z80 held at most %d lines; waits for room %d' % (g(300) << 8 | g(301), g(305), g(302), g(303) << 8 | g(304)))
if g(173) == 0x5A and mode == 'late': print('parts (VBTEST):', ' '.join('%s %.1f' % (n, (g(102 + j * 2) << 8 | g(103 + j * 2)) / 10) for j, n in enumerate(['step', 'draw', 'dma', 'map', 'sound', 'clouds', 'player', 'enemies', 'fx', 'dango', 'cloud-spr', 'moon/tengu/fans/item', 'actors/mallets/springs', 'pops', 'draw_fx', 'ambient'])))
print('state hash %02x%02x%02x%02x' % (g(169), g(168), g(167), g(166)) + ('  sprite hash (VBTEST) %02x%02x%02x%02x' % (g(177), g(176), g(175), g(174)) if g(173) in (0x5A, 0x5B) else ''))
print('late', g(90) << 8 | g(91), 'of', g(92) << 8 | g(93), 'lowest stack %x' % (0xFF0000 | g(94) << 8 | g(95)))
if mode in ('prof', 'late-prof'):
    syms = []
    for l in subprocess.run(['m68k-linux-gnu-nm', '-n', '-S', elf], capture_output=True, text=True).stdout.split('\n'):
        p = l.split()
        if len(p) == 4 and p[2] in 'tT': syms.append((int(p[0], 16), int(p[1], 16), p[3]))
    tot = collections.Counter()
    for j in range(250):
        c = g(260 + j)
        if not c: continue
        lo, hi = j * 512, j * 512 + 512
        ov = [(max(lo, a), min(hi, a + s), n) for a, s, n in syms if a < hi and a + s > lo]
        L = sum(b - a for a, b, n in ov) or 1
        for a, b, n in ov: tot[n] += c * (b - a) / L
    s = sum(tot.values()) or 1
    for n, c in tot.most_common(40): print('%5.1f%% %s' % (100 * c / s, n))
elif mode == 'fine':
    rows = []
    for j in range(62):
        b = g(260 + j * 4) << 8 | g(261 + j * 4); c = g(262 + j * 4) << 8 | g(263 + j * 4)
        if c: rows.append((b * (1 << sh) + base, c))
    out = subprocess.run(['m68k-linux-gnu-addr2line', '-e', elf, '-f'] + [hex(a) for a, c in rows], capture_output=True, text=True).stdout.split('\n')
    agg = collections.Counter()
    for k, (a, c) in enumerate(rows): agg[out[2 * k] + ' ' + out[2 * k + 1].split('/')[-1]] += c
    for n, c in agg.most_common(40): print(c, n)
