#!/usr/bin/env python3
"""progress: the game's progress from the position, for choosing the net's output bucket (gtrain.py --progress) — what the
strong programs use where engine.c uses the number of pieces in hand.

The progress is a sum of one weight per feature (gtrain's 2534 piece / hand features, of both perspectives, so it does not
depend on the side to move). The weights are fitted here so that sigmoid(sum + bias) follows the game ply of the training
positions (ply / the 95th percentile of the plies, at most 1). 7 thresholds then cut the positions into 8 equal parts.

  python3 progress.py train.bin [more.bin ...] out.prg [--count 20000000] [--passes 3]
      fits on the first --count positions and writes out.prg: "PRG8", 2534 int16 weights (x 512), 7 int32 thresholds
      (on the sum of the whole-number weights). Prints how well the sum follows the ply, and what each part looks like.
  python3 progress.py --check net.bin data.bin --kptool <kptool> [--n 100000]
      the buckets of a net trained with --progress, computed here and by the engine (kptool bucket): they must be the same.

Needs what gtrain.py needs (torch, numpy, cc)."""
import argparse, os, struct, subprocess, sys
import numpy as np
import torch
from gtrain import Data, NF

Q = 512
def sums(w, fu, ft): return w[fu.astype(np.int64)].sum(1) + w[ft.astype(np.int64)].sum(1)
def hand_count(fu): return ((fu >= 2268) & (fu < 2534)).sum(1)   # (one feature per piece in hand: both sides' are in each perspective)
def bucket_of(s, th): return (s[:, None] >= th[None, :]).sum(1)

def check(a):
    b = open(a.net, 'rb').read(); n = 4 + 2534 * 2 + 7 * 4; t = b[-n:]
    if t[:4] != b'PRG8': sys.exit(f'{a.net}: no progress weights at its end (not trained with --progress)')
    w = np.concatenate([np.frombuffer(t, '<i2', 2534, 4).astype(np.int64), np.zeros(1, np.int64)]); th = np.frombuffer(t, '<i4', 7, 4 + 2534 * 2).astype(np.int64)
    d = Data([a.data], a.n, a.threads, limit=a.n); fu, ft, sc, rs, ply, bk = d.get()
    mine = bucket_of(sums(w, fu, ft), th); mine[rs == -2] = -1
    out = subprocess.run([a.kptool, 'bucket', a.net, a.data, str(len(mine))], capture_output=True, text=True)
    eng = np.array([int(x) for x in out.stdout.split()], np.int64)
    if len(eng) != len(mine): sys.exit(f'kptool printed {len(eng)} lines for {len(mine)} positions\n{out.stderr[-400:]}')
    bad = int((eng != mine).sum())
    print(f'{len(mine)} positions: {bad} differ' + ('' if bad else '  (the engine and the trainer choose the same bucket)'))
    print('  share of each bucket: ' + ' '.join(f'{100 * (mine == k).mean():.1f}%' for k in range(8)))
    sys.exit(1 if bad else 0)

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('files', nargs='*'); ap.add_argument('--count', type=int, default=20_000_000); ap.add_argument('--passes', type=float, default=3.0)
    ap.add_argument('--batch', type=int, default=16384); ap.add_argument('--threads', type=int, default=8); ap.add_argument('--lr', type=float, default=0.02)
    ap.add_argument('--check', action='store_true'); ap.add_argument('--net', default=''); ap.add_argument('--data', default=''); ap.add_argument('--kptool', default=''); ap.add_argument('--n', type=int, default=100_000)
    a = ap.parse_args()
    if a.check:
        if len(a.files) == 2: a.net, a.data = a.files
        if not (a.net and a.data and a.kptool): sys.exit('progress.py --check net.bin data.bin --kptool <kptool>')
        return check(a)
    if len(a.files) < 2: sys.exit('progress.py train.bin [more.bin ...] out.prg')
    paths, out = a.files[:-1], a.files[-1]
    CH = a.batch * 16; data = Data(paths, CH, a.threads, limit=a.count); total = int(data.total * a.passes)
    # the ply that counts as "the end": the 95th percentile of the first chunk
    first = data.get(); ok = first[3] != -2; p0 = first[4][ok].astype(np.float64)
    if len(p0) < 1000 or p0.std() < 5: sys.exit(f'the plies of this data do not say how far the game is (mean {p0.mean() if len(p0) else 0:.1f}, spread {p0.std() if len(p0) else 0:.1f}): no progress to fit')
    pmax = float(np.percentile(p0, 95))
    print(f'{data.total / 1e6:.1f} million positions x {a.passes} passes; ply: mean {p0.mean():.0f}, median {np.median(p0):.0f}, 95% under {pmax:.0f}', flush=True)
    torch.manual_seed(1)
    W = torch.nn.Parameter(torch.zeros(2535)); B = torch.nn.Parameter(torch.zeros(1)); opt = torch.optim.Adam([W, B], lr=a.lr)
    mask = torch.ones(2535); mask[2534] = 0   # (the padding has no weight)
    seen, step, c = 0, 0, first
    while seen < total:
        fu, ft, sc, rs, ply, bk = c
        fu_t, ft_t = torch.from_numpy(fu.astype(np.int64)), torch.from_numpy(ft.astype(np.int64))
        tg = torch.from_numpy(np.minimum(ply.astype(np.float32) / pmax, 1.0)); wt = torch.from_numpy((rs != -2).astype(np.float32))
        for b in range(0, len(tg), a.batch):
            for g in opt.param_groups: g['lr'] = a.lr * 0.02 ** min(1.0, seen / max(total, 1))
            sl = slice(b, b + a.batch); Wm = W * mask
            z = Wm[fu_t[sl]].sum(1) + Wm[ft_t[sl]].sum(1) + B
            loss = (torch.nn.functional.binary_cross_entropy_with_logits(z, tg[sl], reduction='none') * wt[sl]).sum() / wt[sl].sum().clamp(min=1)
            opt.zero_grad(set_to_none=True); loss.backward(); opt.step(); step += 1; seen += min(a.batch, len(tg) - b)
            if step % 200 == 0: print(f'{seen / 1e6:7.1f}M  loss {loss.item():.5f}', flush=True)
        if seen < total: c = data.get()
    w = np.clip(np.rint((W * mask).detach().numpy().astype(np.float64) * Q), -32767, 32767).astype(np.int64)
    # thresholds and the report: on up to 4 million positions (the stream goes round, so these are from the fitted ones)
    S, P, HB, HC = [], [], [], []
    for _ in range(max(1, min(4_000_000, data.total) // CH)):
        fu, ft, sc, rs, ply, bk = data.get(); ok = rs != -2
        S.append(sums(w, fu, ft)[ok]); P.append(ply[ok].astype(np.float64)); HB.append(bk[ok].astype(np.int64)); HC.append(hand_count(fu)[ok].astype(np.float64))
    S, P, HB, HC = map(np.concatenate, (S, P, HB, HC))
    th = np.array([int(np.ceil(np.quantile(S, k / 8))) for k in range(1, 8)], np.int64)
    for k in range(1, 7): th[k] = max(th[k], th[k - 1] + 1)
    with open(out + '.tmp', 'wb') as f: f.write(b'PRG8'); f.write(w[:2534].astype('<i2').tobytes()); f.write(th.astype('<i4').tobytes())
    os.replace(out + '.tmp', out)
    pb = bucket_of(S, th); cp = lambda x: float(np.corrcoef(x, np.minimum(P, pmax))[0, 1])
    print(f'wrote {out}  (bias {B.item():+.3f}, thresholds {" ".join(str(int(x)) for x in th)})')
    print(f'how well the ply is followed (correlation, {len(S) / 1e6:.1f} million positions): progress {cp(S.astype(np.float64)):.3f}, pieces in hand {cp(HC):.3f}')
    print(f'same bucket as by the pieces in hand: {100 * (pb == HB).mean():.1f}%')
    print('bucket   share   ply mean   pieces in hand (mean)   by pieces in hand: share, ply mean')
    for k in range(8):
        m, h = pb == k, HB == k
        print(f'  {k}     {100 * m.mean():5.1f}%   {P[m].mean() if m.any() else 0:6.1f}   {HC[m].mean() if m.any() else 0:8.1f}                {100 * h.mean():5.1f}%  {P[h].mean() if h.any() else 0:6.1f}')

if __name__ == '__main__': main()
