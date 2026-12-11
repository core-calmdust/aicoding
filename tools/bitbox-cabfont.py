#!/usr/bin/env python3
"""BITBOX — the print fonts of a game's cabinet art (bitbox/games/<game>/cab/cabinet.js): subsets of
Dela Gothic One (logo, headings, numbers) and M PLUS Rounded 1c ExtraBold (card text), both SIL OFL 1.1.
Only the characters the cards use in ja / Latin / Cyrillic languages (zh, ko, hi, ar use the device's fonts).
Usage: python3 tools/bitbox-cabfont.py [game] DelaGothicOne-Regular.ttf MPLUSRounded1c-ExtraBold.ttf   (game: mochi if left out)
(the TTFs from github.com/google/fonts: ofl/delagothicone, ofl/mplusrounded1c). Needs fonttools + brotli."""
import json, subprocess, sys, os
from fontTools import subset
ROOT = os.path.join(os.path.dirname(__file__), '..')
args = sys.argv[1:]
GAME = args.pop(0) if len(args) == 3 else 'mochi'
SRC = os.path.join(ROOT, 'bitbox/games', GAME, 'cab/cabinet.js')
OUT = os.path.join(ROOT, 'bitbox/games', GAME, 'cab')
js = "global.window={MOCHI_ART:{},ROLLER_ART:{}};global.document={};" + open(SRC, encoding='utf-8').read().split('/* ---------------- loading')[0].replace("(function () {\n'use strict';", '') + "\nprocess.stdout.write(JSON.stringify(TX));"
TX = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
own = [l for l in TX if l not in ('zh', 'zh-TW', 'ko', 'hi', 'ar')]
text = ''.join(v for l in own for v in TX[l].values())
ascii_ = ''.join(chr(c) for c in range(32, 127))
extra = 'ぺったんたん！DANGO COLLECTOR PETTANTAN!ROLLER BLAZE¥〜「」“”○×・→←↑↓★1234567890'
def cut(src, dst, chars):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.name_IDs = ['*']; o.notdef_outline = True
    f = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(text=chars); s.subset(f); subset.save_font(f, dst, o)
    print(dst, os.path.getsize(dst), 'bytes', len(set(chars)), 'chars')
cut(args[0], os.path.join(OUT, 'cabfont-dela.woff2'), text + ascii_ + extra)
cut(args[1], os.path.join(OUT, 'cabfont-round.woff2'), text + ascii_ + extra)
