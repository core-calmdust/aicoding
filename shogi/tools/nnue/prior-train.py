# Learned prior of quiet moves (experiment 2026-12-02, engine.c P69; the idea of move probabilities from features is Gekisashi's / Gikou's).
# Samples: a build with -DPRIOR_DUMP and PRIORDUMP=<prefix> (usimatch): a node where a quiet move that was not the table move cut,
# its quiet moves and the scores they were ordered by.  python3 prior-train.py "<prefix>.*" out 4 ; the .npy without the last 5
# values, as float32, is the file for PRIORW=.  Model: logit(move) = sum of table weights; softmax over the node's quiet moves.
import sys, glob, numpy as np, torch
NPC = 35
def rel(a, b): return (a // 9 - b // 9 + 8) * 17 + (a % 9 - b % 9 + 8)
NBD = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
NB = np.full((82, 8), 81, np.int64)
for s in range(81):
    for k, (dr, dc) in enumerate(NBD):
        r, c = s // 9 + dr, s % 9 + dc
        if 0 <= r < 9 and 0 <= c < 9: NB[s, k] = r * 9 + c
# feature blocks: name, size per piece class
BLK = [('to', 81), ('toEK', 289), ('toOK', 289), ('frEK', 289), ('frOK', 289), ('toPrev', 289), ('frPrev', 289), ('nbTo', 8 * 30), ('nbFr', 8 * 30)]
OFF = {}; o = 0
for n, z in BLK: OFF[n] = o; o += z * NPC
NW = o; NF = 5 + 2 + 8 + 8
def load(files, limit=10**9):
    feats, hist, lab, grp, meta, pos = [], [], [], [], [], []; g = 0
    for fn in files:
        buf = open(fn, 'rb').read(); p = 0
        while p + 105 <= len(buf) and g < limit:
            hd = buf[p:p + 8]; us, k0, k1, prev, depth, kind = hd[0], hd[1], hd[2], hd[3], hd[4], hd[5]; n2 = hd[6] | hd[7] << 8
            if p + 105 + n2 * 8 > len(buf): break
            bd = np.frombuffer(buf, np.int8, 81, p + 8).astype(np.int64); mv = np.frombuffer(buf, np.int32, n2 * 2, p + 105).reshape(n2, 2); p += 105 + n2 * 8
            if us: bd = bd[::-1]
            col = bd >> 4; tp = bd & 15
            occ = np.where(bd == 0, 0, np.where(col == us, tp, 14 + tp)); occ = np.append(occ, 29)
            fl = (lambda s: 80 - s) if us else (lambda s: s)
            ok, ek = fl(k1 if us else k0), fl(k0 if us else k1)
            m = mv[:, 0].astype(np.int64); f = m & 127; t = (m >> 7) & 127; pr = (m >> 14) & 1; y = (m >> 20) & 1
            drop = f > 80; t2 = np.where(us, 80 - t, t); f2 = np.where(drop, 81, np.where(us, 80 - f, f))
            pc = np.where(drop, 28 + f - 81, (occ[np.minimum(f2, 80)] - 1) * 2 + pr); pc = np.clip(pc, 0, NPC - 1)
            F = np.full((n2, NF), NW, np.int64)
            def put(col_, name, idx, mask=None):
                v = OFF[name] + pc * dict(BLK)[name] + idx
                F[:, col_] = v if mask is None else np.where(mask, v, NW)
            put(0, 'to', t2); put(1, 'toEK', rel(t2, ek)); put(2, 'toOK', rel(t2, ok))
            fs = np.minimum(f2, 80)
            put(3, 'frEK', rel(fs, ek), ~drop); put(4, 'frOK', rel(fs, ok), ~drop)
            if prev != 255:
                pv = fl(prev); put(5, 'toPrev', rel(t2, pv)); put(6, 'frPrev', rel(fs, pv), ~drop)
            for k in range(8):
                nb = NB[t2, k]; oc = np.where(nb == f2, 0, occ[nb]); put(7 + k, 'nbTo', k * 30 + oc)
                nb = NB[f2, k]; put(15 + k, 'nbFr', k * 30 + occ[nb], ~drop)
            feats.append(F); hist.append(mv[:, 1].astype(np.float32)); pos.append(np.arange(n2)); lab.append(y); grp.append(np.full(n2, g)); meta.append((depth, kind, n2)); g += 1
    return np.concatenate(feats), np.concatenate(hist), np.concatenate(lab), np.concatenate(grp), g, np.array(meta), np.concatenate(pos)
def acc(logit, lab, grp, ng):
    # top-1 and mean rank of the cutting move
    best = torch.full((ng,), -1e30).scatter_reduce(0, grp, logit, 'amax')
    ly = torch.zeros(ng).scatter_add(0, grp, logit * lab)
    rank = torch.zeros(ng).scatter_add(0, grp, (logit > ly[grp]).float())
    return (rank == 0).float().mean().item(), (rank < 3).float().mean().item(), (rank >= 10).float().mean().item(), rank.mean().item()
if __name__ == '__main__':
    files = sorted(glob.glob(sys.argv[1])); out = sys.argv[2]; ep = int(sys.argv[3]) if len(sys.argv) > 3 else 6
    F, H, Y, G, ng, meta, PO = load(files, int(sys.argv[4]) if len(sys.argv) > 4 else 10**9)
    print('groups', ng, 'moves', len(Y), 'mean quiets', len(Y) / ng, flush=True)
    F = torch.from_numpy(F); H = torch.from_numpy(H); Y = torch.from_numpy(Y).float(); G = torch.from_numpy(G)
    nv = ng // 10; va = G >= ng - nv; tr = ~va
    PO = torch.from_numpy(PO).float(); SP = torch.stack([(H >= 80000002).float(), (H == 80000001).float(), (H == 79000000).float(), (H == 0).float()], 1); H = torch.where(H > 7e7, torch.zeros_like(H), H.clamp(-40000, 40000))
    print('order tried    top1 %.3f top3 %.3f 11+ %.3f mean rank %.2f' % acc(-PO[va], Y[va], G[va] - (ng - nv), nv))
    print('history order  top1 %.3f top3 %.3f 11+ %.3f mean rank %.2f' % acc(H[va], Y[va], G[va] - (ng - nv), nv))
    w = torch.zeros(NW + 1, requires_grad=True); a = torch.zeros(5, requires_grad=True)
    opt = torch.optim.Adam([w, a], lr=0.02)
    Ft, Ht, Yt, Gt = F[tr], H[tr], Y[tr], G[tr]; ntr = ng - nv; SPt = SP[tr]
    for use_h in (0, 1):
        with torch.no_grad(): w.zero_(); a.zero_()
        opt = torch.optim.Adam([w, a], lr=0.02)
        for e in range(ep):
            perm = torch.randperm(ntr); bs = 4096; tot = 0
            order = torch.argsort(Gt)   # moves grouped
            starts = torch.searchsorted(Gt[order], torch.arange(ntr + 1))
            for b in range(0, ntr, bs):
                gs = perm[b:b + bs]
                idx = torch.cat([order[starts[g]:starts[g + 1]] for g in gs.tolist()])
                gmap = torch.full((ntr,), -1, dtype=torch.long); gmap[gs] = torch.arange(len(gs)); gi = gmap[Gt[idx]]
                wz = torch.cat([w[:NW], torch.zeros(1)])
                lg = wz[Ft[idx]].sum(1) + ((a[0] * Ht[idx] / 100 + SPt[idx] @ a[1:]) if use_h else 0)
                mx = torch.full((len(gs),), -1e30).scatter_reduce(0, gi, lg.detach(), 'amax')
                lse = torch.log(torch.zeros(len(gs)).scatter_add(0, gi, torch.exp(lg - mx[gi]))) + mx
                loss = (lse - torch.zeros(len(gs)).scatter_add(0, gi, lg * Yt[idx])).mean() + 1e-6 * (w ** 2).sum()
                opt.zero_grad(); loss.backward(); opt.step(); tot += loss.item() * len(gs)
            with torch.no_grad():
                wz = torch.cat([w[:NW], torch.zeros(1)]); lg = wz[F[va]].sum(1) + ((a[0] * H[va] / 100 + SP[va] @ a[1:]) if use_h else 0)
                print(('prior+hist' if use_h else 'prior only'), 'epoch', e, 'loss %.4f' % (tot / ntr), 'a ' + ' '.join('%.3f' % x for x in a.tolist()), 'valid top1 %.3f top3 %.3f 11+ %.3f mean rank %.2f' % acc(lg, Y[va], G[va] - (ng - nv), nv), flush=True)
        np.save(out + ('.h' if use_h else '') + '.npy', np.append(w.detach().numpy()[:NW], a.detach().numpy()))
