#!/usr/bin/env python3
# SPSA: tune the search's numbers (engine.c TUNE_LIST) by many short games of the engine against itself (2026-12-09).
# Each step plays one pair of games (the same opening, colours swapped) between theta + c*delta and theta - c*delta and moves
# theta toward the side that scored more (Fishtest's formulas: c_end, r_end, alpha 0.602, gamma 0.101, A = N/10).
# Python's standard library only; the games are tools/nnue/nntool.c `match` against a -DTUNE build of tools/uci.c.
#   python3 tools/spsa/spsa.py run    [--pairs 30000] [--ms 80] [--workers N] [--state nnwork/spsa-state.json]
#   python3 tools/spsa/spsa.py verify [--games 2000] [--ms 80] [--workers N] [--state ...]   tuned vs the built-in numbers
#   python3 tools/spsa/spsa.py show   [--state ...]                                          the values (rounded), to send
# Stop with Ctrl-C at any time; `run` again goes on from the state file. Run from the repository's chess/ folder.
import sys, os, re, json, math, random, subprocess, threading, time
from concurrent.futures import ThreadPoolExecutor
A = sys.argv[1:]
def opt(k, d): return type(d)(A[A.index('--' + k) + 1]) if '--' + k in A else d
CMD = A[0] if A else 'run'
HERE = os.path.dirname(os.path.abspath(__file__)); CHESS = os.path.normpath(os.path.join(HERE, '../..'))
W = os.environ.get('WORK', os.path.join(CHESS, 'nnwork'))
STATE = opt('state', os.path.join(W, 'spsa-state.json')); MS = opt('ms', 80); WORKERS = opt('workers', max(1, (os.cpu_count() or 2) - 1))
NET = opt('net', os.path.join(W, 'nnue.bin'))
def build():
    os.makedirs(W, exist_ok=True)
    cc = os.environ.get('CC', 'cc')
    subprocess.check_call([cc, '-O3', '-w', '-DNN_KB=32', '-o', os.path.join(W, 'nntool'), 'tools/nnue/nntool.c'], cwd=CHESS)
    subprocess.check_call([cc, '-O3', '-w', '-DNN_KB=32', '-DTUNE', '-o', os.path.join(W, 'chess-uci-tune'), 'tools/uci.c'], cwd=CHESS)
    if not os.path.exists(NET):   # the site's net, unpacked
        import gzip; open(NET, 'wb').write(gzip.open(os.path.join(CHESS, 'nnue.bin.gz')).read())
def params():   # name, default, min, max from engine.c's TUNE_LIST
    src = open(os.path.join(CHESS, 'engine.c')).read()
    return [(m[0], int(m[1]), int(m[2]), int(m[3])) for m in re.findall(r'X\(T_(\w+), (-?\d+), (-?\d+), (-?\d+)\)', src)]
P = params()
def load():
    if os.path.exists(STATE):
        s = json.load(open(STATE))
        for n, d, lo, hi in P: s['theta'].setdefault(n, float(d))
        return s
    return {'k': 0, 'theta': {n: float(d) for n, d, lo, hi in P}, 'wins': 0, 'losses': 0, 'draws': 0}
def opts(th): return ','.join('%s=%d' % (n, round(v)) for n, v in th.items())
def pair(oa, ob, seed, games=2):
    bin_ = os.path.join(W, 'chess-uci-tune')
    r = subprocess.run([os.path.join(W, 'nntool'), 'match', bin_, NET, NET, '%dms' % MS, str(games), str(seed), oa, ob], capture_output=True, text=True)
    m = re.search(r'\+(\d+) -(\d+) =(\d+)', r.stdout)
    if not m: raise RuntimeError('match failed: ' + r.stderr[-300:])
    return tuple(int(x) for x in m.groups())
def run():
    N = opt('pairs', 30000); s = load(); lock = threading.Lock(); alpha, gamma = 0.602, 0.101; A_ = N / 10
    rng = {n: (lo, hi) for n, d, lo, hi in P}
    cend = {n: max(1.0, (hi - lo) / 20) for n, d, lo, hi in P}; rend = 0.002
    print('SPSA: %d numbers, %d pairs, %d ms a move, %d workers, from pair %d' % (len(P), N, MS, WORKERS, s['k']), flush=True)
    def step(_):
        with lock:
            if s['k'] >= N: return
            k = s['k'] + 1; s['k'] = k; th = dict(s['theta'])
        delta = {n: random.choice((-1, 1)) for n in th}
        ck = {n: cend[n] * N ** gamma / k ** gamma for n in th}
        ak = {n: rend * cend[n] ** 2 * (A_ + N) ** alpha / (A_ + k) ** alpha for n in th}
        plus = {n: min(rng[n][1], max(rng[n][0], th[n] + ck[n] * delta[n])) for n in th}
        minus = {n: min(rng[n][1], max(rng[n][0], th[n] - ck[n] * delta[n])) for n in th}
        w, l, d = pair(opts(plus), opts(minus), random.getrandbits(31))
        res = w - l
        with lock:
            for n in th:
                R = ak[n] / ck[n] ** 2
                s['theta'][n] = min(rng[n][1], max(rng[n][0], s['theta'][n] + R * ck[n] * res * delta[n]))
            s['wins'] += w; s['losses'] += l; s['draws'] += d
            if k % 20 == 0:
                json.dump(s, open(STATE + '.tmp', 'w'), indent=1); os.replace(STATE + '.tmp', STATE)
            if k % 200 == 0:
                print('pair %d/%d  %s' % (k, N, opts(s['theta'])), flush=True)
    with ThreadPoolExecutor(WORKERS) as ex:
        for _ in ex.map(step, range(N - s['k'])): pass
    json.dump(s, open(STATE, 'w'), indent=1); print('done:', opts(s['theta']))
def verify():
    s = load(); G = opt('games', 2000); per = 20; jobs = max(1, G // per); tot = [0, 0, 0]; lock = threading.Lock()
    print('verify: tuned vs built-in, %d games, %d ms a move' % (jobs * per, MS), flush=True)
    def one(i):
        w, l, d = pair(opts(s['theta']), '', 1000003 * (i + 1), per)
        with lock:
            tot[0] += w; tot[1] += l; tot[2] += d; n = sum(tot); sc = (tot[0] + tot[2] / 2) / n
            v = (tot[0] * (1 - sc) ** 2 + tot[1] * sc ** 2 + tot[2] * (0.5 - sc) ** 2) / n; e = 1.96 * math.sqrt(v / n)
            el = lambda x: -400 * math.log10(1 / min(.999, max(.001, x)) - 1)
            print('%d games: +%d -%d =%d  Elo %+.0f (%+.0f .. %+.0f)' % (n, tot[0], tot[1], tot[2], el(sc), el(sc - e), el(sc + e)), flush=True)
    with ThreadPoolExecutor(WORKERS) as ex:
        for _ in ex.map(one, range(jobs)): pass
def show():
    s = load(); print('pairs', s['k'])
    for n, d, lo, hi in P: print('%-12s %6d -> %6d' % (n, d, round(s['theta'][n])))
if CMD in ('run', 'verify'): build()
{'run': run, 'verify': verify, 'show': show}[CMD]()
