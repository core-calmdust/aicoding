#!/usr/bin/env python3
"""More openings for the matches: random walks through the site's book (shogi/book.json), a move drawn by its count.
  python3 tools/match/gen-openings.py [lines (1000)] [seed (1)] > tools/match/openings-1000.txt
openings.txt has 100 lines = 200 different games with the colours swapped; at a fixed number of nodes the engines repeat
themselves, so more games than that are copies. Lines are 10 to 24 plies, all different, none a prefix of another."""
import json, os, random, sys
N = int(sys.argv[1]) if len(sys.argv) > 1 else 1000; random.seed(int(sys.argv[2]) if len(sys.argv) > 2 else 1)
book = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'book.json')))
START = 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL'
def parse(s):
    b = []
    for row in s.split('/'):
        r = []; i = 0
        while i < len(row):
            c = row[i]
            if c.isdigit(): r += [''] * int(c)
            elif c == '+': r.append('+' + row[i + 1]); i += 1
            else: r.append(c)
            i += 1
        b.append(r)
    return b
def key(b, black, hand):
    rows = []
    for r in b:
        s = ''; e = 0
        for c in r:
            if c == '': e += 1
            else: s += (str(e) if e else '') + c; e = 0
        rows.append(s + (str(e) if e else ''))
    h = ''.join((str(hand[p]) if hand[p] > 1 else '') + p for p in 'RBGSNLPrbgsnlp' if hand.get(p, 0))
    return '/'.join(rows) + (' b ' if black else ' w ') + (h or '-')
def apply(b, black, hand, m):
    tx, ty = 9 - int(m[2]), ord(m[3]) - 97
    if m[1] == '*':
        p = m[0] if black else m[0].lower(); hand[p] -= 1; b[ty][tx] = p; return
    fx, fy = 9 - int(m[0]), ord(m[1]) - 97; p = b[fy][fx]; c = b[ty][tx]
    if c: c = c[-1]; c = c.upper() if black else c.lower(); hand[c] = hand.get(c, 0) + 1
    b[fy][fx] = ''; b[ty][tx] = ('+' + p) if m.endswith('+') else p
out = set(); tries = 0
while len(out) < N * 2 and tries < N * 400:
    tries += 1; b = parse(START); black = True; hand = {}; line = []; L = random.randint(10, 24)
    while len(line) < L:
        e = book.get(key(b, black, hand))
        if not e: break
        e = [x for x in e if x[1] >= 3] or e
        m = random.choices([x[0] for x in e], [x[1] for x in e])[0]
        apply(b, black, hand, m); line.append(m); black = not black
    if len(line) >= 10: out.add(' '.join(line))
out = sorted(out); out = [l for i, l in enumerate(out) if not (i + 1 < len(out) and out[i + 1].startswith(l + ' '))]
random.shuffle(out)
print('\n'.join(out[:N]))
