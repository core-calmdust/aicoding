#!/usr/bin/env python3
# The positions of a sample (17-byte records of rvtrain: P, O, the game's result for P) with their values re-read by our own
# search (rvlabel label ... --empties 0-60 --blend 0: the same positions, the search's value) -> three files of the same
# positions in the same shuffled order, each as <out>_<name>/ply00.bin (a folder rvx reads):
#   o: the game's result (as the sample)   s: the search's value   h: the mean of the two (rounded to a disc)
#   python3 netz/relabel-mix.py sample.bin searched.bin out
# rvlabel writes its processes' parts one after another, so the two files are in different orders: they are paired by position
# (sorted by P, O; the same position twice is paired in the order it comes — the pairs within such a group can be swapped,
# which changes nothing for the search's file and little for the mix).
import sys, os, numpy as np
REC = np.dtype([('P', '<u8'), ('O', '<u8'), ('t', 'i1')])
a = np.fromfile(sys.argv[1], dtype=REC); b = np.fromfile(sys.argv[2], dtype=REC); out = sys.argv[3]
if len(a) != len(b): sys.exit('sizes differ: %d and %d (label the whole sample: --empties 0-60, no --take)' % (len(a), len(b)))
ia = np.lexsort((a['O'], a['P'])); ib = np.lexsort((b['O'], b['P']))
if not (np.array_equal(a['P'][ia], b['P'][ib]) and np.array_equal(a['O'][ia], b['O'][ib])): sys.exit('the two files do not hold the same positions')
s = np.empty(len(a), dtype=np.int8); s[ia] = b['t'][ib]          # the search's value in the sample's order
d = s.astype(np.int32) - a['t'].astype(np.int32)
print('%d positions: search - result: mean %+.2f, mean |difference| %.2f' % (len(a), d.mean(), np.abs(d).mean()))
perm = np.random.RandomState(1).permutation(len(a))
for name, t in (('o', a['t']), ('s', s), ('h', np.rint((a['t'].astype(np.float64) + s) / 2).astype(np.int8))):
    r = a.copy(); r['t'] = t; os.makedirs('%s_%s' % (out, name), exist_ok=True); r[perm].tofile('%s_%s/ply00.bin' % (out, name))
