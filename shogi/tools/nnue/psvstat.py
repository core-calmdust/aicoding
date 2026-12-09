#!/usr/bin/env python3
"""psvstat: what a PackedSfenValue file's scores look like (the first --n records, or --skip some first).
  python3 psvstat.py a.bin [b.bin ...] [--n 2000000] [--oscale-ref ref.bin]
Per file: records, |score| mean / median, the share over 3000, the mean of min(|score|, 1500) for game ply >= 16 ("size":
steady against the tails), results (win / draw / loss of the side to move) and how well sigmoid(score / 600) tells them.
--oscale-ref ref.bin: the last line is "oscale <size of ref / size of the first file>" = gtrain.py's --oscale for a net
whose output should stay as large as one trained on ref.bin with --oscale 1.0.
  python3 psvstat.py --fit teacher.bin same-positions.bin
The two files hold the same positions in the same order (relabel.py's output for the first records of teacher.bin): the
teacher's score t is a win rate sigmoid(t / 600); which s makes sigmoid(m / s) of the other file's score m fit it best
(least squares)? "oscale <s / 600>" = gtrain.py's --oscale (with --scale 600) for a net that learns the teacher's win rate
and gives it on the other file's scale — the one the search's margins are tuned for."""
import argparse, os, sys
import numpy as np
PSV = np.dtype([('sfen', 'u1', 32), ('score', '<i2'), ('move', '<u2'), ('ply', '<u2'), ('result', 'i1'), ('pad', 'u1')])
def size_of(path, n, skip=0, quiet=False):
    total = os.path.getsize(path) // 40
    d = np.fromfile(path, dtype=PSV, count=min(n, max(total - skip, 0)), offset=skip * 40)
    if not len(d): sys.exit(f'{path}: no records')
    s = d['score'].astype(np.float64); a = np.abs(s); r = d['result'].astype(np.float64); p = d['ply']
    mid = a[p >= 16]; size = float(np.minimum(mid, 1500).mean()) if len(mid) else float('nan')
    if not quiet:
        e = 1 / (1 + np.exp(-s / 600)); ok = np.abs(r) <= 1
        print(f'{path}: {total} records ({os.path.getsize(path) / 1e9:.1f} GB' + ('' if os.path.getsize(path) % 40 == 0 else ', NOT a multiple of 40 bytes') + f'), looked at {len(d)}')
        print(f'  |score| mean {a.mean():.0f}  median {np.median(a):.0f}  over 3000: {100 * (a > 3000).mean():.1f}%  size {size:.0f}  ply mean {p.mean():.0f}, under 16: {100 * (p < 16).mean():.1f}%')
        print(f'  results win {100 * (r == 1).mean():.1f}% draw {100 * (r == 0).mean():.1f}% loss {100 * (r == -1).mean():.1f}% other {100 * (~ok).mean():.1f}%'
              f'  score against result: error {float((((e - (r + 1) / 2) ** 2)[ok]).mean()) if ok.any() else float("nan"):.3f}')
    return size
def fit(fa, fb, n):
    b = np.fromfile(fb, dtype=PSV, count=n); a = np.fromfile(fa, dtype=PSV, count=len(b))
    if not len(b) or len(a) != len(b): sys.exit('--fit: the second file must hold the first records of the first')
    if not (a['sfen'] == b['sfen']).all(): sys.exit('--fit: the positions differ')
    t = a['score'].astype(np.float64); m = b['score'].astype(np.float64); v = 1 / (1 + np.exp(-t / 600))
    err = lambda s: float(((1 / (1 + np.exp(-m / s)) - v) ** 2).mean())
    lo, hi = 50.0, 3000.0
    for _ in range(60):   # (golden section: the error has one minimum in s)
        x1, x2 = hi - (hi - lo) * 0.618, lo + (hi - lo) * 0.618
        if err(x1) < err(x2): hi = x2
        else: lo = x1
    s = (lo + hi) / 2; near = np.abs(m) <= 400
    print(f'{len(b)} positions: correlation of the scores {np.corrcoef(np.clip(t, -3000, 3000), np.clip(m, -3000, 3000))[0, 1]:.3f}, of the win rates {np.corrcoef(v, 1 / (1 + np.exp(-m / s)))[0, 1]:.3f}')
    print(f'  teacher |score| median {np.median(np.abs(t)):.0f}, the other {np.median(np.abs(m)):.0f}; near balance (|other| <= 400) teacher = {float((t[near] * m[near]).sum() / max((m[near] ** 2).sum(), 1)):.2f} x other')
    print(f'  best fit: teacher win rate = sigmoid(other / {s:.0f})  (error {err(s):.4f}; with 600: {err(600.0):.4f})')
    print(f'oscale {s / 600:.3f}')
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('files', nargs='+'); ap.add_argument('--n', type=int, default=2_000_000); ap.add_argument('--skip', type=int, default=0)
    ap.add_argument('--oscale-ref', default=''); ap.add_argument('--fit', action='store_true')
    a = ap.parse_args()
    if a.fit:
        if len(a.files) != 2: sys.exit('--fit teacher.bin same-positions.bin')
        return fit(a.files[0], a.files[1], a.n)
    sizes = [size_of(f, a.n, a.skip) for f in a.files]
    if a.oscale_ref:
        ref = size_of(a.oscale_ref, a.n)
        print(f'oscale {min(1.3, max(0.4, ref / sizes[0])):.3f}')
if __name__ == '__main__': main()
