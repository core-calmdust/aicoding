# PETTANTAN! (Famicom): the tutorial's captions — the band of text under the HUD that tells each lesson what to do
# (the arcade's tutorial tips, bitbox/games/mochi: rewrapped for 256 px). Japanese in the story's 16 px glyphs
# (screens.jnarrow), English in the 7 px font, both white on the HUD's backdrop.
# The band is screen rows 3 .. cap - 1: row 3 blank, two rows a line, the last row a rule in R3 (TID_BOX + 1). Above
# the band's split the CHR banks R0-R2 are caption banks (core.s: the NMI puts cap_bk in, the first band IRQ the play
# field's back): every caption's glyph tiles sit in three 1 KB banks, R0 always one with the blank tile at 0.
import json, os, sys
import bgart
from screens import jnarrow

JA = [
    ['← → で歩いて、団子を取ろう'],
    ['Ａ でジャンプ。', '長押しで高く跳べる'],
    ['はしごの前で', '↑ を押すと登れる'],
    ['太鼓のジャンプ台に乗ると、', '上の階まで跳べる'],
    ['↓ を押しながら Ａ で、', '床をすり抜けて下りる'],
    ['左右の端はつながっている。', '右へ抜けると左から出る'],
    ['小さい妖怪は跳び越せる。', 'たぬきのぽんたんを跳び越そう'],
    ['うちわを拾って Ｂ で風。', '止まった妖怪に触ると', '蹴り飛ばせる'],
    ['大きな鬼のあおべえは', '跳び越せない。', 'はしごで逃げながら団子を取ろう'],
    ['団子を全部取ると、天狗が', '「月の餅」を落とす。', '取ればクリア！'],
]
EN = [
    'WALK WITH ← → AND PICK UP THE DANGO',
    'A JUMPS. HOLD IT TO JUMP HIGHER',
    'PRESS ↑ AT A LADDER TO CLIMB',
    'STEP ON THE TAIKO DRUM PAD TO BOUNCE UP A FLOOR',
    'HOLD ↓ AND PRESS A TO DROP THROUGH THE FLOOR',
    'THE LEFT AND RIGHT EDGES JOIN: RUN OFF THE RIGHT, COME BACK ON THE LEFT',
    'SMALL YOKAI CAN BE JUMPED. JUMP OVER PONTAN THE TANUKI',
    'GRAB THE FAN AND PRESS B TO BLOW. TOUCH A STUNNED YOKAI TO KICK IT AWAY',
    "AOBEE THE BIG ONI CAN'T BE JUMPED. DODGE HIM ON THE LADDERS AND TAKE THE DANGO",
    'TAKE EVERY DANGO AND THE TENGU DROPS THE MOON MOCHI. GRAB IT TO CLEAR!',
]
# after the last lesson (in lesson 10's band, written while it plays): the arcade's NOW PICK A MODE AND PLAY!
FIN_JA = ['モードを選んで遊ぼう！']
FIN_EN = 'NOW PICK A MODE AND PLAY!'
EN_W = 30
INK = 2              # palette 3's colour 2: white in every theme
TOP = 3              # the band's first screen row

def wrap(s, w=EN_W):
    out, cur = [], ''
    for word in s.split(' '):
        if cur and len(cur) + 1 + len(word) > w: out.append(cur); cur = word
        else: cur = (cur + ' ' + word) if cur else word
    out.append(cur)
    return out

def lines(i, ja):
    return JA[i] if ja else wrap(EN[i])

def cap_rows(i):
    """the band of lesson i ends at screen row cap - 1: two rows a line, as many as its longer language needs"""
    n = max(len(JA[i]), len(wrap(EN[i])))
    return TOP + 2 + 2 * n          # row 3 blank, 2n rows of text, the rule

Z = tuple([0] * 64)
def ja_cells(ch):
    g = jnarrow(ch)
    return [tuple(INK if g[r][c] else 0 for r in range(8 * a, 8 * a + 8) for c in range(8 * b, 8 * b + 8)) for a in range(2) for b in range(2)]
def en_cell(ch):
    return tuple(v for row in bgart.font_tile(ch, INK) for v in row)

def layout(ls, ja, n):
    """→ [(row, col, [tile tuple, ...])]: the text centred in the band's 2n rows"""
    out = []
    if ja:
        for k, l in enumerate(ls):
            w = sum(8 if c == ' ' else 16 for c in l); assert w <= 240, l
            x = (256 - w) // 2 // 8
            r = TOP + 1 + (n - len(ls)) + 2 * k
            top, bot = [], []
            for c in l:
                if c == ' ': top.append(Z); bot.append(Z); continue
                t = ja_cells(c); top += [t[0], t[1]]; bot += [t[2], t[3]]
            out.append((r, x, top)); out.append((r + 1, x, bot))
    else:
        off = (2 * n - (2 * len(ls) - 1)) // 2
        for k, l in enumerate(ls):
            assert len(l) <= EN_W, l
            x = (32 - len(l)) // 2
            out.append((TOP + 1 + off + 2 * k, x, [Z if c == ' ' else en_cell(c) for c in l]))
    return out

# ---- packing the glyph tiles into banks: R0 is always bank 0 (the blank at 0 and the most shared tiles), R1 and R2 two
# more per caption. Packed once by an integer program (python3 tools/tutcap.py --solve: pip install pulp==2.9.0, its
# CBC solver; a few minutes) into tutcap-banks.json, which the build reads: each tile there is named by where it comes
# from (Japanese: the glyph and its quarter, English: the letter), so the file stays readable and is checked each build.
PACK = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tutcap-banks.json')
def tile_names():
    """tile -> a name ('ja:<glyph><quarter 0-3>' / 'en:<letter>') for every tile a caption uses"""
    names = {}
    for i in range(10):
        for l in JA[i] + (FIN_JA if i == 9 else []):
            for ch in l:
                if ch == ' ': continue
                for q, t in enumerate(ja_cells(ch)): names.setdefault(t, 'ja:%s%d' % (ch, q))
        for l in wrap(EN[i]) + ([FIN_EN] if i == 9 else []):
            for ch in l:
                if ch != ' ': names.setdefault(en_cell(ch), 'en:' + ch)
    names.pop(Z, None)
    return names
def covers(sets, banks, asg):
    return all(sets[k] <= set().union(*[set(banks[b]) for b in asg[k]]) for k in sets) and all(len(b) <= 64 for b in banks)
def load_packing(sets):
    names = tile_names(); by = {v: k for k, v in names.items()}
    try:
        J = json.load(open(PACK))
        banks = [[Z] + [by[n] for n in J['banks'][0]]] + [[by[n] for n in b] for b in J['banks'][1:]]
        asg = {(int(k.split(',')[0]), int(k.split(',')[1])): tuple(v) for k, v in J['use'].items()}
        if covers(sets, banks, asg): return banks, asg
    except (OSError, KeyError, ValueError): pass
    raise SystemExit('tools/tutcap-banks.json does not fit the captions: python3 tools/tutcap.py --solve')
def solve(sets, nb=7, limit=900):
    import pulp
    T = sorted(set().union(*sets.values())); ti = {t: k for k, t in enumerate(T)}
    m = pulp.LpProblem('caps', pulp.LpMinimize)
    x = {(k, b): pulp.LpVariable('x%d_%d' % (k, b), cat='Binary') for k in range(len(T)) for b in range(nb)}
    y = {(c, b): pulp.LpVariable('y%d_%d_%d' % (c[0], c[1], b), cat='Binary') for c in sets for b in range(1, nb)}
    for c, st in sets.items():
        m += pulp.lpSum(y[c, b] for b in range(1, nb)) <= 2
        for t in st:
            k = ti[t]; terms = [x[k, 0]]
            for b in range(1, nb):
                w = pulp.LpVariable('w%d_%d_%d_%d' % (k, c[0], c[1], b), cat='Binary')
                m += w <= x[k, b]; m += w <= y[c, b]; terms.append(w)
            m += pulp.lpSum(terms) >= 1
    for b in range(nb): m += pulp.lpSum(x[k, b] for k in range(len(T))) <= (63 if b == 0 else 64)
    big = max(sets, key=lambda c: len(sets[c])); m += y[big, 1] == 1; m += y[big, 2] == 1     # (symmetry)
    m += pulp.lpSum(x.values())
    st = m.solve(pulp.PULP_CBC_CMD(msg=False, timeLimit=limit, threads=4))
    assert pulp.LpStatus[st] == 'Optimal', pulp.LpStatus[st]
    banks = [[T[k] for k in range(len(T)) if x[k, b].value() > 0.5] for b in range(nb)]
    use = {c: [0] + [b for b in range(1, nb) if y[c, b].value() > 0.5] for c in sets}
    for c in use:
        while len(use[c]) < 3: use[c].append(next(b for b in range(1, nb) if b not in use[c]))
    names = tile_names()
    json.dump({'banks': [sorted(names[t] for t in b) for b in banks], 'use': {'%d,%d' % c: v for c, v in sorted(use.items())}},
              open(PACK, 'w'), ensure_ascii=False, indent=0)
    print('tutcap: %d banks %s' % (nb, [len(b) for b in banks]))

def caption_sets():
    caps = {}
    for i in range(10):
        n = cap_rows(i) - TOP - 2 >> 1
        for ja in (1, 0):
            lay = layout(lines(i, ja), ja, n) + (layout(FIN_JA if ja else [FIN_EN], ja, n) if i == 9 else [])
            st = {t for (_, _, ts) in lay for t in ts}; st.discard(Z); caps[(i, ja)] = st
    return caps

def build():
    """→ dict: banks (1 KB each, bytes), caps[(i, ja)] = {'banks': (b0, b1, b2) indexes into banks, 'runs': [(row, col, ids)],
    'fin': runs of the closing line (lesson 10)}, rows[i] = cap"""
    caps = {}
    for i in range(10):
        n = cap_rows(i) - TOP - 2 >> 1
        for ja in (1, 0):
            caps[(i, ja)] = {'lay': layout(lines(i, ja), ja, n)}
            if i == 9: caps[(i, ja)]['fin_lay'] = layout(FIN_JA if ja else [FIN_EN], ja, n)
    def tiles_of(c):
        s = {t for (_, _, ts) in c['lay'] + c.get('fin_lay', []) for t in ts}; s.discard(Z); return s
    sets = {k: tiles_of(c) for k, c in caps.items()}
    banks, asg = load_packing(sets)
    for b in banks: assert len(b) <= 64
    for k, c in caps.items():
        bs = asg[k]
        idmap = {}
        for slot, b in enumerate(bs):
            for j, t in enumerate(banks[b]):
                idmap.setdefault(t, slot * 64 + j)
        idmap[Z] = 0
        c['banks'] = bs
        c['runs'] = [(r, x, [idmap[t] for t in ts]) for (r, x, ts) in c['lay']]
        if 'fin_lay' in c: c['fin'] = [(r, x, [idmap[t] for t in ts]) for (r, x, ts) in c['fin_lay']]
    data = []
    for b in banks:
        d = bytearray(1024)
        for j, t in enumerate(b): d[j * 16:(j + 1) * 16] = bgart.tile_bytes(list(t))
        data.append(bytes(d))
    return {'banks': data, 'caps': caps, 'rows': [cap_rows(i) for i in range(10)]}

if __name__ == '__main__':
    if '--solve' in sys.argv: solve(caption_sets())
    r = build()
    print('caption banks', len(r['banks']), 'rows', r['rows'])
    for i in range(10):
        print(i + 1, r['caps'][(i, 1)]['banks'], r['caps'][(i, 0)]['banks'], [l for l in lines(i, 0)])
