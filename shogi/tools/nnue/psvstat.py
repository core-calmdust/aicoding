#!/usr/bin/env python3
"""psvstat: what a PackedSfenValue file's scores look like (the first --n records, or --skip some first).
  python3 psvstat.py a.bin [b.bin ...] [--n 2000000] [--oscale-ref ref.bin]
Per file: records, |score| mean / median, the share over 3000, the mean of min(|score|, 1500) for game ply >= 16 ("size":
steady against the tails), results (win / draw / loss of the side to move) and how well sigmoid(score / 600) tells them.
--oscale-ref ref.bin: the last line is "oscale <size of ref / size of the first file>" = gtrain.py's --oscale for a net
whose output should stay as large as one trained on ref.bin with --oscale 1.0."""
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
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('files', nargs='+'); ap.add_argument('--n', type=int, default=2_000_000); ap.add_argument('--skip', type=int, default=0)
    ap.add_argument('--oscale-ref', default='')
    a = ap.parse_args()
    sizes = [size_of(f, a.n, a.skip) for f in a.files]
    if a.oscale_ref:
        ref = size_of(a.oscale_ref, a.n)
        print(f'oscale {min(1.3, max(0.4, ref / sizes[0])):.3f}')
if __name__ == '__main__': main()
