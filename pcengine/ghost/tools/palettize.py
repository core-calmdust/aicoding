# GHOST TRAIN (PC Engine): fit a picture's 8 × 8 tiles to a few 16-colour palettes (entry 0 the backdrop, the last ones
# the track's colours, kept in every palette and free for the scenery too): tiles are grouped by colour and each group
# gets the `free` colours that draw its pixels best (weighted k-medoids over the colours present), then each tile goes to
# the palette that draws it with the least error, and round again. A tile's pixels then take their palette's nearest
# colour (so a colour can be lost, but only into a near one, and a stage keeps up to maxpal × free colours).
import numpy as np

def unkey(k): return np.stack([(k >> 6) & 7, (k >> 3) & 7, k & 7], -1).astype(np.int32)
W = np.array([3, 4, 2])                                # (world.py dist: red, green, blue weights)

def palettize(blocks, free, maxpal, fixed, iters=10):
    """blocks: list of 8 × 8 int arrays of colour keys (-1 backdrop). Returns (palettes: list of lists of keys (≤ free,
    the fixed ones left out), choice per block, the blocks remapped to their palettes)."""
    fixed = [int(f) for f in fixed]
    keys = sorted(set(int(v) for b in blocks for v in np.unique(b) if v >= 0))
    K = np.array(keys, np.int32); ki = {k: i for i, k in enumerate(keys)}
    C = unkey(K)
    D = ((C[:, None, :] - C[None, :, :]) ** 2 * W).sum(-1)                  # colour × colour distance
    F = np.array([ki[f] for f in fixed if f in ki], np.int32)
    # each block as a histogram over the colours
    Hst = np.zeros((len(blocks), len(keys)), np.float64)
    for i, b in enumerate(blocks):
        v, n = np.unique(b[b >= 0], return_counts=True)
        for a, m in zip(v.tolist(), n.tolist()): Hst[i, ki[a]] = m
    used = Hst.sum(1) > 0
    def fixed_err(): return D[:, F].min(1) if len(F) else np.full(len(keys), 1e9)
    FE = fixed_err()
    def err_to(P):                                       # per colour: its distance to the nearest of palette P or the fixed ones
        e = FE.copy()
        if len(P): e = np.minimum(e, D[:, P].min(1))
        return e
    def best_pal(w):                                     # w: colour weights; the free colours that draw them best
        cand = np.nonzero(w > 0)[0]
        cand = cand[~np.isin(cand, F)] if len(F) else cand
        P = []
        cur = FE.copy()
        for _ in range(min(free, len(cand))):           # greedy
            gain = (w[:, None] * np.maximum(0, cur[:, None] - D[:, cand])).sum(0)
            j = cand[int(gain.argmax())]
            if gain.max() <= 0: break
            P.append(int(j)); cur = np.minimum(cur, D[:, j])
        for _ in range(3):                               # swaps
            better = False
            for a in range(len(P)):
                rest = P[:a] + P[a + 1:]; base = err_to(rest)
                tot = (w[:, None] * np.minimum(base[:, None], D[:, cand])).sum(0)
                j = int(cand[int(tot.argmin())])
                if j != P[a] and tot.min() < (w * np.minimum(base, D[:, P[a]])).sum() - 1e-9: P[a] = j; better = True
            if not better: break
        return P
    # start: split the blocks by their mean colour (k-means over the used blocks, maxpal groups)
    mean = (Hst @ C) / np.maximum(1, Hst.sum(1))[:, None]
    idx = np.nonzero(used)[0]
    rng = np.random.default_rng(1)
    cent = mean[idx[rng.choice(len(idx), min(maxpal, len(idx)), replace=False)]] if len(idx) else np.zeros((1, 3))
    for _ in range(12):
        lab = ((mean[idx, None, :] - cent[None]) ** 2).sum(-1).argmin(1)
        cent = np.array([mean[idx[lab == g]].mean(0) if (lab == g).any() else cent[g] for g in range(len(cent))])
    choice = np.zeros(len(blocks), np.int32); choice[idx] = lab
    pals = []
    for it in range(iters):
        pals = [best_pal(Hst[choice == g].sum(0)) for g in range(len(cent))]
        E = np.stack([Hst @ err_to(P) for P in pals], 1)                     # block × palette error
        nc = np.where(used, E.argmin(1), choice)
        if (nc == choice).all() and it: break
        choice = nc
    # the blocks in their palettes' colours
    maps = []
    for P in pals:
        Q = P + list(F)
        m = np.full(512, -1, np.int32)
        m[K] = K[np.array(Q)[D[:, Q].argmin(1)]] if len(Q) else K
        maps.append(m)
    out = [np.where(b >= 0, maps[choice[i]][np.maximum(b, 0)], -1) for i, b in enumerate(blocks)]
    palettize.err = float(sum((Hst[i] * err_to(pals[choice[i]])).sum() for i in range(len(blocks))))
    return [[int(K[j]) for j in P] for P in pals], choice.tolist(), out
