#!/usr/bin/env python3
"""Apply the export of tools/touch-editor.html to touch.js.
  python3 mahjong/tools/apply-touch.py export.txt   (or paste on stdin)
Lines:  ZONES <id>:[[...]]   /   LIPS <id>:[x,y]
Replaces that character's line in ZONES and her entry in LIPS, and bumps touch.js VER."""
import re, sys, os
P = os.path.join(os.path.dirname(__file__), '..', 'touch.js')
src = open(sys.argv[1]).read() if len(sys.argv) > 1 else sys.stdin.read()
s = open(P, encoding='utf-8').read(); n = 0
for m in re.finditer(r'^ZONES (\w+):(\[.*\])\s*$', src, re.M):
    i, arr = m.group(1), m.group(2)
    s, k = re.subn(r'\n  ' + i + r':\[\[[^\n]*?\]\](,?)', lambda x: '\n  ' + i + ':' + arr + x.group(1), s, count=1)
    assert k == 1, 'not in ZONES: ' + i; n += 1
for m in re.finditer(r'^LIPS (\w+):\[([0-9.]+),([0-9.]+)\]\s*$', src, re.M):
    i = m.group(1)
    s, k = re.subn(r'([,{])' + i + r':\[[0-9.]+,[0-9.]+\]', lambda x: f'{x.group(1)}{i}:[{m.group(2)},{m.group(3)}]', s, count=1)
    assert k == 1, 'not in LIPS: ' + i
s = re.sub(r'const VER = (\d+);', lambda x: f'const VER = {int(x.group(1)) + 1};', s, count=1)
open(P, 'w', encoding='utf-8').write(s)
print(n, 'characters updated')
