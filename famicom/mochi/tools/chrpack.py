# PETTANTAN! (Famicom): share the pictures' last, partly used CHR banks (12-13, to make room in the 256 KB).
# A picture's tiles end in a bank that holds only some of them (a story screen's TileSet: ids 0..n-1, n % 64 in its
# last bank; a stage card: its stage bank and its own bank, tools/card.py pack); the rest of that bank is never
# shown by that picture. Here those part-banks are packed together: each gets a place (an offset) in a shared bank,
# the picture's ids in it move up by that offset (screens.shift_ids, card.shift_region), and the shared bank holds
# every member's tiles side by side. A part-bank that changes with the picture's animation frames needs one shared
# bank per distinct look (the j-th shared bank holds every member's j-th look); members that never change ride in
# all of them. Nothing on screen changes: each picture sees exactly its own tiles where it points (checked below).
import screens, card, bgart

def shown_tiles(r):
    """every tile a story screen can show, as pixels (or the font's id), per frame: the nametable with and without
    its reveals, the reveals, the alternates, the digit cells"""
    sc = r['sc']; split = sc.split_row if sc.split_row is not None else 30
    def px(f, row, t):
        ks = r['banks_top' if row < split else 'banks_bot'][f]
        return ks[t // 64][(t % 64) * 16:(t % 64 + 1) * 16] if t // 64 < len(ks) else ('font', t)
    out = []
    for f in range(len(r['banks_top'])):
        for name in ('nt', 'nt_full'):
            out.append([px(f, cy, t) for cy, row in enumerate(r[name]) for t in row])
        out.append([[px(f, row + k // w, x) for k, x in enumerate(tiles)] for (t, row, c, w, h, tiles) in r['entries']])
        out.append([[px(f, row, x) for x in ta + tb] for (row, c, w, h, ta, tb) in r['alts']])
        if sc.digit: out.append([[px(f, sc.digit[0], x) for x in ks] for ks in r['digs']])
    return out

def card_ok(cd):
    """every tile of the card (and its round digits) is where its id points, in the banks it will use"""
    data = bytearray(4096)
    for i, t in enumerate(cd.ids): data[i * 16:(i + 1) * 16] = bgart.tile_bytes(list(t))
    phys = getattr(cd, 'phys', {})
    def bank(k): return phys.get(k, bytes(data[k * 1024:(k + 1) * 1024]))
    want = set(cd.tiles)
    if cd.rnd: want |= set(card.digit_tiles(False)) | set(card.digit_tiles(True)) | set(card.digit_glyphs())
    for t in want:
        if t not in cd.first: continue           # (the other language's digits: asm_tables reads only its own)
        i = cd.first[t]
        if bank(i // 64)[(i % 64) * 16:(i % 64 + 1) * 16] != bgart.tile_bytes(list(t)): return False
    return True

def pack(items):
    """items: [(looks, size)]. Bins hold up to 64 tiles; a bin costs as many banks as its members' most looks.
    The two-look members first (first fit), then the one-look ones by branch and bound for the fewest new bins
    (deterministic). Returns [[looks, used, [(item index, place)]]]"""
    order = sorted(range(len(items)), key=lambda i: (-items[i][0], -items[i][1], i))
    bins = []
    multi = [i for i in order if items[i][0] > 1]; single = [i for i in order if items[i][0] == 1]
    for i in multi:
        m, s = items[i]
        fit = [b for b in bins if b[0] >= m and 64 - b[1] >= s]
        b = min(fit, key=lambda b: (b[0] - m, 64 - b[1])) if fit else None
        if b is None: b = [m, 0, []]; bins.append(b)
        b[2].append((i, b[1])); b[1] += s
    base = [b[1] for b in bins]
    sizes = [items[i][1] for i in single]
    best = [None, None]
    import math
    def go(k, used, assign, nnew):
        if best[0] is not None and nnew >= best[0]: return
        if k == len(sizes):
            best[0], best[1] = nnew, list(assign); return
        rest = sum(sizes[k:]); free = sum(64 - u for u in used)
        if best[0] is not None and nnew + max(0, math.ceil((rest - free) / 64)) >= best[0]: return
        s = sizes[k]; tried = set()
        for j, u in enumerate(used):
            if u + s <= 64 and u not in tried:
                tried.add(u); used[j] += s; assign.append(j)
                go(k + 1, used, assign, nnew); used[j] -= s; assign.pop()
        used.append(s); assign.append(len(used) - 1)
        go(k + 1, used, assign, nnew + 1); used.pop(); assign.pop()
    go(0, list(base), [], 0)
    for i, j in zip(single, best[1]):
        while j >= len(bins): bins.append([1, 0, []])
        b = bins[j]; b[2].append((i, b[1])); b[1] += items[i][1]
    return bins

def plan(results, cards):
    """results: [(name, r)] from screens.build_screen; cards: card.Card list (after card.pack). Shifts the ids in
    place, puts the shared banks into r['banks_top'/'banks_bot'] and cd.phys; returns (part-banks before, after)"""
    members = {}          # (looks, size) -> [apply(place, shared banks)]
    def add(looks, s, fn): members.setdefault((tuple(looks), s), []).append(fn)
    for name, r in results:
        for side in ('top', 'bot'):
            n = r['n_' + side]
            if not n or n % 64 == 0: continue
            q, s = n // 64, n % 64
            looks = []
            for ks in r['banks_' + side]:
                assert not any(ks[q][s * 16:]), (name, side)
                if ks[q] not in looks: looks.append(ks[q])
            ji = [looks.index(ks[q]) for ks in r['banks_' + side]]
            def fn(off, phys, r=r, side=side, q=q, ji=ji, s=s):
                screens.shift_ids(r, side, q, off)
                out = []
                for ks, j in zip(r['banks_' + side], ji):
                    ks = list(ks)
                    assert ks[q][off * 16:(off + s) * 16] == phys[j][off * 16:(off + s) * 16]
                    ks[q] = phys[j]; out.append(ks)
                r['banks_' + side] = out
            add(looks, s, fn)
    for cd in cards:
        for (k, s, b) in card.part_banks(cd):
            def fn(off, phys, cd=cd, k=k):
                card.shift_region(cd, k, off)
                if not hasattr(cd, 'phys'): cd.phys = {}
                cd.phys[k] = phys[0]
            add([b], s, fn)
    before = sum(len(k[0]) for k in members)
    seen = [(name, r, shown_tiles(r)) for name, r in results]
    assert all(card_ok(cd) for cd in cards)
    keys = list(members)
    bins = pack([(len(k[0]), k[1]) for k in keys])
    for b in bins:
        phys = []
        for j in range(b[0]):
            data = bytearray(1024)
            for i, off in b[2]:
                looks, s = keys[i]
                data[off * 16:(off + s) * 16] = looks[j if len(looks) > 1 else 0][:s * 16]
            phys.append(bytes(data))
        for i, off in b[2]:
            for fn in members[keys[i]]: fn(off, phys)
    for name, r, lk in seen: assert shown_tiles(r) == lk, 'chrpack changed the picture ' + name
    for cd in cards: assert card_ok(cd), 'chrpack changed the card ' + cd.name
    return before, sum(b[0] for b in bins)
