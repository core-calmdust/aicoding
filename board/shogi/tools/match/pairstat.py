#!/usr/bin/env python3
"""pairstat: a match's result counted by PAIRS of games (the same opening with the colours swapped), from usimatch's logs.

  python3 pairstat.py [--flip] [--sprt lo,hi] [--label text] log [log ...]

usimatch plays games 1+2, 3+4, ... from the same opening, so the two results of a pair are not independent: a lopsided opening
gives one win each whatever the engines. Counting a pair as one result (0, 1/2, 1, 3/2 or 2 points: five outcomes) measures
the spread that is really there, which is smaller than the per-game one — the same games tell more.
  nElo   the difference in units of that spread ("normalised Elo": (mean - 1/2) / (sd of a pair's mean score x sqrt 2), on the
         Elo scale 800 / ln 10). It does not move with the draw rate or with how wild the openings are; its 95% range is
         about +-(962 / sqrt(pairs)) whatever the engines.
  Elo    the usual figure from the score, with its 95% range from the pairs' spread.
  --sprt lo,hi   a sequential test between "nElo = lo" and "nElo = hi" (e.g. 0,10: is it a gain?; -10,0: is it no loss?),
         errors 5% each way: the log-likelihood ratio from the pairs (normal approximation) and whether it has reached
         +2.94 (hi accepted) or -2.94 (lo accepted). Looking at it while the match runs is allowed: that is what it is for.
  --flip the logs count for the OTHER side (match-kp.sh: usimatch's "we" is the current net).
A log's last game is dropped if it has no partner. The method is the one fishtest and other testers use; the code is ours."""
import math, re, sys

def read(paths, flip):
    pairs = []; games = [0, 0, 0]
    for p in paths:
        r = []
        for line in open(p, errors='replace'):
            m = re.match(r'game \d+ \(we (?:sente|gote)\): (win|loss|draw)', line)
            if m: r.append({'win': 2, 'draw': 1, 'loss': 0}[m.group(1)])
        if flip: r = [2 - x for x in r]
        for x in r: games[2 - x] += 1
        pairs += [r[i] + r[i + 1] for i in range(0, len(r) - 1, 2)]
    return pairs, games

def stats(pairs):
    n = len(pairs); c = [pairs.count(k) for k in range(5)]
    mu = sum(pairs) / (4 * n); var = sum((x / 4 - mu) ** 2 for x in pairs) / n   # a pair's mean score per game: 0 .. 1
    return n, c, mu, var

def elo(s):
    s = min(max(s, 1e-6), 1 - 1e-6); return -400 * math.log10(1 / s - 1)

def main():
    a = sys.argv[1:]; flip = '--flip' in a; sprt = None; label = ''
    if flip: a.remove('--flip')
    if '--sprt' in a: i = a.index('--sprt'); sprt = [float(x) for x in a[i + 1].split(',')]; del a[i:i + 2]
    if '--label' in a: i = a.index('--label'); label = a[i + 1] + ': '; del a[i:i + 2]
    pairs, g = read(a, flip)
    if len(pairs) < 2: print(label + 'no pairs finished'); return 1
    n, c, mu, var = stats(pairs); se = math.sqrt(var / n); K = 800 / math.log(10)
    print(f'{label}+{g[0]} -{g[2]} ={g[1]}  score {(g[0] + g[1] / 2) / max(sum(g), 1):.3f}  Elo {elo(mu):+.0f} ({elo(mu - 1.96 * se):+.0f} .. {elo(mu + 1.96 * se):+.0f})')
    if var <= 0: print(f'  {n} pairs, all the same'); return 0
    t = (mu - 0.5) / math.sqrt(2 * var); e = 1.96 / math.sqrt(2 * n)
    print(f'  {n} pairs [0, 1/2, 1, 3/2, 2 points]: {c}   nElo {t * K:+.1f} +-{e * K:.1f}')
    if sprt:
        t0, t1 = (x / K * math.sqrt(2) for x in sprt); x = (mu - 0.5) / math.sqrt(var)   # in units of a pair's sd
        llr = n * (t1 - t0) * (2 * x - t0 - t1) / 2; b = math.log(0.95 / 0.05)
        print(f'  SPRT nElo {sprt[0]:g} against {sprt[1]:g}: LLR {llr:+.2f} (stops at -{b:.2f} / +{b:.2f}): ' + (f'{sprt[1]:g} accepted' if llr >= b else f'{sprt[0]:g} accepted' if llr <= -b else 'not decided yet'))
    return 0

if __name__ == '__main__': sys.exit(main())
