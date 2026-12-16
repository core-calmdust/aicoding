#!/usr/bin/env python3
# KING CUCKOO's tables (src/clock.c): the pendulum's swing by its phase, the bob by the swing, the rod's pieces along it.
# game.js stepClock: pa = sin(ph) × 0.8 rad (0.95 when angry); clockBob: 50 px from the pivot at pa. pa in 1/128 rad.
import math, os
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build')
o = ['/* tools/clocktab.py */']
for nm, amp in (('CK_PAC', 0.8), ('CK_PAF', 0.95)):
    o.append(f'static const s8 {nm}[256] TABSEC = {{' + ','.join(str(round(math.sin(i * math.pi / 128) * amp * 128)) for i in range(256)) + '};')
# (|pa| 0..128: the bob's x and y from the pivot)
o.append('static const u8 CK_BX[129] TABSEC = {' + ','.join(str(round(50 * math.sin(a / 128))) for a in range(129)) + '};')
o.append('static const u8 CK_BY[129] TABSEC = {' + ','.join(str(round(50 * math.cos(a / 128))) for a in range(129)) + '};')
# (the rod's three pieces, 13, 25 and 37 px of the 50 along it: v × k / 50 for v 0..50)
o.append('static const u8 CK_ROD[3][51] TABSEC = {' + ','.join('{' + ','.join(str(round(v * k / 50)) for v in range(51)) + '}' for k in (13, 25, 37)) + '};')
# (the rod's picture, of the 33 at pa -0.96 .. 0.96 by 0.06: by pa + 128)
o.append('static const u8 CK_RODJ[257] TABSEC = {' + ','.join(str(min(32, max(0, round(((a - 128) / 128 + 0.96) / 0.06)))) for a in range(257)) + '};')
# (sin of a byte-turn × 3, 6 and 14, rounded: the weights' bob, the dancers' sway, the house's drift)
for nm, k in (('CK_S3', 3), ('CK_S6', 6), ('CK_S14', 14)):
    o.append(f'static const s8 {nm}[256] TABSEC = {{' + ','.join(str(round(math.sin(i * math.pi / 128) * k)) for i in range(256)) + '};')
open(os.path.join(B, 'clocktab.h'), 'w').write('\n'.join(o) + '\n')
