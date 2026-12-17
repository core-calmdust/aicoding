#!/usr/bin/env python3
"""SPSA: tune the search's constants (engine.c set_param) by self-play at a fixed time per move, with the site's net on both sides.

  python3 tools/match/spsa.py tune [--work ~/shogi-spsa] [--ms 100 | --nodes N] [--procs 6] [--iters 600] [--lr 0.5] [--table v4|v5] [--base "k=v,.."]
      each iteration: every parameter is moved up or down by its step at random (theta+ / theta-), <procs> pairs of games
      (the same opening, colours swapped) are played between the two settings, and each parameter moves a little towards
      the side that won. State in <work>/spsa.json after every iteration: stop with Ctrl+C, the same command continues.
  python3 tools/match/spsa.py test [--work ~/shogi-spsa] [--ms 300 | --nodes N] [--procs 6] [--games 80] [--set "2=80,16=120"]
      a match of a setting (default: the tuned values in spsa.json, rounded) against the engine's defaults; Elo with a 95% range.

  python3 tools/match/spsa.py clock [--fischer 5000,100 | --byo 3000,200] [--set "1=40"] [--vs "0=0/5=0"] [--procs 6] [--games 100]
      thinking on a clock (engine.c TM): the candidate's constants against the other side's, the same clock for both.
  python3 tools/match/spsa.py book [--ms 100 | --nodes N] [--procs 6] [--games 100]
      the site's opening book (book.json): the engine with the book against itself without it, from the start position.
  python3 tools/match/spsa.py tune --yo ~/shogi-yo-ours/yo-ours --table sing|v6 [--base "85=1,91=1,92=2,55=1"] [--nodes 80000 --yo-nodes 40000] --procs 10
      (2026-11-20) tune AGAINST YaneuraOu's search with our evaluation instead of self-play: theta+ and theta- each play it from
      the same opening, and the parameters move towards the one that scored more. Self-play tuning gave +200 Elo against
      ourselves and almost nothing against other programs; this measures what counts. test --yo: the tuned values' score.
  python3 tools/match/spsa.py tune --micro "<folder of つようら王11micro>" --table v9e --base v9e --nodes 40000 --yo-nodes 20000 --procs 10
      (2026-12-17) the same against YaneuraOu + micro (built by yo-gikou.sh OPP=micro), with the site's pair net on our side
      (the default NET since then; YaneuraOu's side cannot read it, so --yo needs NET=.../nnue-s1280.bin.gz).

Switches that are off by default and can be tried with test --set (engine.c set_param):
  24=1 "improving" (less pruning / more reduction by the trend of the static evaluation), 25=1 the table's score as the static
  evaluation, 19=<depth> singular extension from this depth (20: its margin per depth, default 2; 21: 1 = multi-cut),
  10=<margin> razoring, 6=1 countermove ordering, 18=<depth> futility up to this depth (default 2), 26=<depth> late move
  pruning up to this depth (default 3), 13=<depth> the reduction without a table move from this depth.

Both sides are the same engine: one in usimatch (--param), one in kptool over USI (Param<k>); which setting sits in which
program alternates, so a difference between the two programs cancels. Time per move, not nodes: these constants trade
nodes for depth, so only time shows what they are worth. Run nothing else heavy at the same time.
"""
import argparse, json, math, os, random, re, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__)); SHOGI = os.path.dirname(os.path.dirname(HERE))
# name, set_param index, the engine's default (keep in step with engine.c), min, max, step (the size of one trial move)
TABLES = {}
TABLES['v4'] = [
    ('rfpMargin',   2,  112,   40,  200,  10),     # reverse futility: margin per depth
    ('rfpDepth',    1,    8,    3,   10,   1),     # ... up to this depth
    ('futMargin',  16,  123,   40,  250,  12),     # futility of quiet moves: margin per depth
    ('lmpBase',    12,    7,    2,   12,   1),     # late move pruning: moves before it starts
    ('probCut',    23,  162,  100,  400,  20),     # ProbCut margin
    ('aspDelta',   27,   85,   20,  150,   8),     # aspiration window
    ('histLmr',     9, 6749, 2000, 16000, 500),    # history's weight in the reductions (divisor)
    ('lmrDiv',     17,  203,  130,  320,  12),     # reductions: ln(depth) * ln(move number) / (this / 100)
]
# search v5 (set_param 44, the new search function): the one-thread default since 2026-11-19: --table v5 (no --base needed)
TABLES['v5'] = [   # (2026-11-19: the starts are the values of the first tuning = the engine's defaults; wider ranges where it stopped at a limit)
    ('lmpScale',   43,  246,   40, 4000,  40),     # late move pruning: its move count, percent
    ('razor',      58,  346,  100,  900,  40),     # razoring margin per depth
    ('futDepth',   46,    8,    3,   16,   1),     # futility of quiet moves: below this reduced depth
    ('fut0',       47,  131,   10,  400,  20),     # ... margin
    ('fut1',       48,   43,    0,  300,  10),     # ... per reduced depth
    ('nullBase',   52,    6,    2,   12,   1),     # null move reduction
    ('iirDepth',   53,    2,    1,    9,   1),     # no table move: a ply less from this depth
    ('rfpMargin',   2,   73,   20,  220,   8),
    ('rfpDepth',    1,   11,    3,   24,   1),
    ('histLmr',     9, 5049, 1500, 16000, 500),
    ('lmrDiv',     17,  214,  130,  320,  12),
    ('bonus',      42,  297,   60,  800,  30),     # history bonus per depth
    ('aspDelta',   27,   57,   10,  150,   6),
]
# against YaneuraOu's search (--yo): the singular extension; search v6 (reductions v2 + pruning v2: give the switches with --base)
TABLES['sing'] = [
    ('sgDepth',    75,    5,    3,   10,   1),     # singular extension: from this depth
    ('sgMargin',   76,   90,   20,  220,  12),     # ... the margin below the table move's value, per depth (64ths)
    ('sgDouble',   77,   80,   10,  260,  15),     # ... a second ply when the others fail by this much
    ('sgNeg',      79,    2,    0,    4,   1),     # ... not singular: the table move this much shallower
]
# the site's search (v5 + the singular extension) against YaneuraOu's search: its numbers all together
TABLES['v5yo'] = TABLES['sing'][:1] + [
    ('sgMargin',   76,   90,   20,  220,  12),
    ('sgDouble',   77,   40,   10,  260,  12),
    ('sgNeg',      79,    2,    0,    4,   1),
    ('lmpScale',   43,  246,   60,  800,  25),
    ('futDepth',   46,    8,    2,   14,   1),
    ('fut0',       47,  131,   20,  400,  15),
    ('fut1',       48,   43,    0,  300,  10),
    ('nullBase',   52,    6,    2,   12,   1),
    ('rfpMargin',   2,   73,   30,  250,  10),
    ('rfpDepth',    1,   11,    3,   24,   1),
    ('razor',      58,  346,  100,  900,  40),
    ('histLmr',     9, 5049, 1500, 16000, 500),
    ('lmrDiv',     17,  214,  130,  320,  12),
    ('cutR',       54,    1,    0,    4,   1),     # (the default is 0: starts from 1)
    ('bonus',      42,  297,   80,  700,  30),
    ('malusPct',  106,  100,   40,  400,  25),     # the tried quiet moves' malus, percent of the bonus
    ('mainPct',   119,  100,   40,  400,  25),     # the main history's share of the bonus
    ('contPct',   120,  100,   20,  250,  15),     # the continuation histories' share
]
V6_BASE = '85=1,91=1,92=2,55=1,44=1,45=1,62=1'
TABLES['v6'] = TABLES['sing'] + [
    ('notImp',     86,   40,    0,  100,   8),     # reductions: percent more when the static evaluation is not improving
    ('rBase',      88,   90,    0,  260,  15),     # ... the constant (100ths of a ply)
    ('rTtPv',      87,  200,    0,  420,  25),     # ... less on a line that was a PV
    ('rCut',       89,  300,   50,  620,  30),     # ... more at an expected cut node
    ('rFirst',     93,  520,  300,  900,  30),     # ... a first move is read shallower above this reduction
    ('deeper',     95,   50,    0,  160,  10),     # the re-search: a ply deeper when the reduced search beat the best by this
    ('shallower',  96,    8,    0,   60,   5),     # ... a ply shallower when it beat it by less than this
    ('lmrBonus',   97,  600,    0, 1600, 100),     # ... the continuation histories' bonus for a re-searched move
    ('contPrune',  98, 2500,  500, 8000, 300),     # pruning: continuation history below minus this x depth
    ('capFut0',    99,  230,   50,  520,  25),     # ... a capture that cannot reach alpha: margin
    ('capFut1',   100,  250,   80,  520,  25),     # ... per reduced depth
    ('seeCap',    101,  180,   60,  420,  20),     # ... captures and checks losing more than this x depth
    ('fut0',      102,  160,   40,  420,  20),     # ... quiet moves that cannot reach alpha: margin
    ('fut1',      103,  120,   40,  320,  12),     # ... per reduced depth
    ('futAbove',  104,   90,    0,  260,  15),     # ... more when the static evaluation is above alpha
    ('seeQuiet',  105,   23,    8,   60,   3),     # ... quiet moves losing more than this x reduced depth squared
    ('histPrune',  81, 2000,  600, 8000, 250),     # ... the history's weight in the depth a move is judged at (divisor)
    ('histLmr',     9, 5049, 1500, 16000, 500),
    ('lmpScale',   43,  300,   80,  700,  20),     # (2026-11-25: from 300, not YaneuraOu's 100: at 100 pruning v2 lost 4-23-1 to the default search, at 300 it won 19-6-3)
    ('lmrDiv',     17,  214,  130,  320,  12),
]
# search v6 with the pruning before the move loop, the table cut-off and the quiescence search in YaneuraOu's manner too, so
# that the tuning can trade pruning before the loop against pruning in it (2026-11-25): --table v6all --base V6ALL_BASE
V6ALL_BASE = '85=1,91=1,92=2,55=1,110=1,113=1,115=2'
TABLES['v6all'] = TABLES['v6'] + [
    ('rfpMargin',   2,   91,   40,  220,  10),     # static cut: margin per depth (YaneuraOu's region; the site's own default is 73 up to depth 11)
    ('rfpDepth',    1,   18,    6,   24,   1),
    ('nullEval',  112,  390,  100,  700,  30),     # null move at expected cut nodes: the static evaluation this far above beta - 13 * depth
    ('razorAll',  114,  342,  150,  700,  30),     # razoring at expected all-nodes: this much below alpha per depth
    ('qsFut',     116,  350,  100,  700,  30),     # quiescence: a capture that cannot reach alpha with this margin is skipped
]

# (2026-11-27) the same parameters starting from the values adopted as search v6 (engine.c's defaults, tuned with the 512 net),
# to tune again with the site's new net: --table v6b --base V6ALL_BASE
V6_ADOPTED = {75: 4, 76: 83, 77: 110, 79: 3, 86: 31, 88: 169, 87: 163, 89: 315, 93: 400, 95: 62, 96: 3, 97: 1087, 98: 3261, 99: 207, 100: 297, 101: 179,
              102: 81, 103: 98, 104: 85, 105: 29, 81: 1935, 9: 6247, 43: 379, 17: 182, 2: 67, 1: 18, 112: 391, 114: 220, 116: 239}
TABLES['v6b'] = [(n, k, V6_ADOPTED.get(k, d), min(lo, V6_ADOPTED.get(k, d)), max(hi, V6_ADOPTED.get(k, d)), st) for n, k, d, lo, hi, st in TABLES['v6all']]

# (2026-12-02) v6b plus how the history tables are fed (0.62: YaneuraOu takes about 7 times more from the quiet moves that failed
# than it gives the one that cut, 968 x depth against 133 x depth; ours gave and took the same). --base "...,117=1" (no table move from a
# node where every move failed low).
TABLES['v8'] = TABLES['v6b'] + [('histBonus', 42, 200, 60, 500, 30), ('histMalusPct', 106, 300, 100, 900, 60), ('histMalusDecay', 107, 90, 60, 100, 4), ('histCountScale', 109, 256, 64, 1024, 60)]

# (2026-12-04) search v9: the start Y2 — YaneuraOu's numbers and every switch that makes the foundation the same (history v9,
# the root window, the light quiescence search, its singular extension), doc 0.69-0.71. The table: v6b's parameters at Y2's
# values (the old history numbers are not read by history v9) plus the triple-extension margin, the quiet move's allowance
# and the root window; V9_BASE: the rest of Y2, to pass as --base.
Y2 = "85=1,91=1,92=2,55=1,110=1,113=1,115=2,75=6,76=59,77=2,78=70,80=170,19=1,79=2,86=43,88=90,87=200,89=330,93=520,95=50,96=8,97=600,98=2500,99=230,100=250,101=180,102=160,103=120,104=90,105=23,81=2000,9=5049,43=100,125=1,17=222,2=91,1=13,112=390,114=342,116=350,7=0,8=1,63=1,90=1,117=1,84=100,42=133,106=700,107=90,21=1,41=16,98=4136,81=3000,9=9554,20=12,79=3"
_y2 = dict((int(k), int(v)) for k, v in (x.split('=') for x in Y2.split(',')))
TABLES['v9'] = [(n, k, _y2.get(k, d), min(lo, _y2.get(k, d)), max(hi, _y2.get(k, d) * 2 if _y2.get(k, d) > hi else hi), st) for n, k, d, lo, hi, st in TABLES['v6b']] + [('sgTriple', 78, 70, 0, 250, 15), ('sgQuiet', 80, 170, 0, 400, 30), ('rootDelta', 20, 12, 5, 60, 3)]
V9_BASE = ','.join(f'{k}={v}' for k, v in _y2.items() if k not in [t[1] for t in TABLES['v9']])
# (2026-12-05) the second round: the first round's values (doc 0.72) with the quiet checks of the first quiescence ply and the
# check extension back on (each better on both yardsticks, doc 0.73). --table v9b --base v9b; test --set y3.
Y3 = "85=1,91=1,92=2,55=0,110=1,113=1,115=2,19=1,125=1,7=1,8=1,63=1,90=1,117=1,84=100,42=133,106=700,107=90,21=1,41=16,75=7,76=27,77=53,79=4,86=96,88=92,87=288,89=398,93=502,95=76,96=13,97=107,98=3341,99=220,100=265,101=229,102=120,103=142,104=93,105=18,81=3701,9=8415,43=84,17=283,2=43,1=11,112=330,114=184,116=194,78=148,80=49,20=19"
_y3 = dict((int(k), int(v)) for k, v in (x.split('=') for x in Y3.split(',')))
TABLES['v9b'] = [(n, k, _y3.get(k, d), min(lo, _y3.get(k, d)), max(hi, _y3.get(k, d)), st) for n, k, d, lo, hi, st in TABLES['v9']]
V9B_BASE = ','.join(f'{k}={v}' for k, v in _y3.items() if k not in [t[1] for t in TABLES['v9b']])
Y4 = "85=1,91=1,92=2,55=0,110=1,113=1,115=2,19=1,125=1,7=1,8=1,63=1,90=1,117=1,84=100,42=133,106=700,107=90,21=1,41=16,75=5,76=80,77=2,79=3,86=96,88=60,87=244,89=388,93=423,95=51,96=21,97=110,98=3088,99=217,100=343,101=166,102=90,103=160,104=120,105=11,81=3942,9=8418,43=105,17=291,2=44,1=16,112=409,114=176,116=139,78=188,80=122,20=22"
# (2026-12-06) the third round, at more nodes (200000 to YaneuraOu's 100000: nearer the top levels' real searches): from the
# adopted values (Y4 = engine.c's defaults). --table v9c --base v9c
_y4 = dict((int(k), int(v)) for k, v in (x.split('=') for x in Y4.split(',')))
TABLES['v9c'] = [(n, k, _y4.get(k, d), min(lo, _y4.get(k, d)), max(hi, _y4.get(k, d)), st) for n, k, d, lo, hi, st in TABLES['v9b']]
V9C_BASE = ','.join(f'{k}={v}' for k, v in _y4.items() if k not in [t[1] for t in TABLES['v9c']])
# (2026-12-07) the third round's values (200000 nodes to YaneuraOu's 100000) with the good-capture threshold (13 = 100): doc 0.77. test --set y5
Y5 = "85=1,91=1,92=2,55=0,110=1,113=1,115=2,19=1,125=1,7=1,8=1,63=1,90=1,117=1,84=100,42=133,106=700,107=90,21=1,41=16,75=5,76=57,77=46,79=3,86=76,88=67,87=221,89=390,93=433,95=39,96=16,97=170,98=3055,99=224,100=305,101=181,102=45,103=157,104=66,105=14,81=3898,9=7459,43=119,17=248,2=47,1=20,112=368,114=239,116=111,78=187,80=114,20=26,13=100"

# (2026-12-11) the fourth round: from the adopted values (Y5 = engine.c's defaults) with the root's reductions (130, 131: doc
# 0.95, 0.96) among the numbers. --table v9d --base v9d (openings-1000.txt: every pair of games a different opening)
_y5 = dict((int(k), int(v)) for k, v in (x.split('=') for x in Y5.split(',')))
TABLES['v9d'] = [(n, k, _y5.get(k, d), min(lo, _y5.get(k, d)), max(hi, _y5.get(k, d)), st) for n, k, d, lo, hi, st in TABLES['v9c']] + [('rootLmrFrom', 130, 2, 1, 8, 1), ('rootLmrPct', 131, 100, 20, 260, 15)]
V9D_BASE = ','.join(f'{k}={v}' for k, v in _y5.items() if k not in [t[1] for t in TABLES['v9d']])

# (2026-12-12) the fourth round's values (doc 0.98) = engine.c's defaults. test --set y6
Y6 = "85=1,91=1,92=2,55=0,110=1,113=1,115=2,19=1,125=1,7=1,8=1,63=1,90=1,117=1,84=100,42=133,106=700,107=90,21=1,41=16,75=4,76=96,77=8,79=3,86=71,88=98,87=206,89=395,93=406,95=34,96=11,97=365,98=1955,99=98,100=294,101=79,102=53,103=151,104=71,105=19,81=4517,9=7465,43=147,17=257,2=44,1=20,112=333,114=319,116=168,78=245,80=191,20=41,13=100,130=2,131=107"

# (2026-12-17) the fifth round, for the pair net (nnue-p2048, doc 1.01): from the adopted values (Y6 = engine.c's defaults).
# --table v9e --base v9e, against YaneuraOu + micro (--micro <its folder>): YaneuraOu's side cannot read our pair net, and
# micro is what we are measured against anyway.
_y6 = dict((int(k), int(v)) for k, v in (x.split('=') for x in Y6.split(',')))
TABLES['v9e'] = [(n, k, _y6.get(k, d), min(lo, _y6.get(k, d)), max(hi, _y6.get(k, d)), st) for n, k, d, lo, hi, st in TABLES['v9d']]
V9E_BASE = ','.join(f'{k}={v}' for k, v in _y6.items() if k not in [t[1] for t in TABLES['v9e']])

PARAMS = TABLES['v4']

THREADS = 1; THREADS_VS = 0      # (--threads-vs: the threads of the defaults' side in test, when not the same)
def build(work):
    os.makedirs(work, exist_ok=True)
    mt = ['-DMT', '-DSEARCH2_MT', '-lpthread'] if max(THREADS, THREADS_VS) > 1 else []     # (--threads: the MT build, with search v5 in it)
    site = os.path.join(work, 'site.bin')
    net = os.environ.get('NET', f'{SHOGI}/nnue-p2048.bin.gz')     # the site's net since 2026-12-17 (NET=.../nnue-s1280.bin.gz: the one before; --yo needs that one, YaneuraOu's side does not read NUEP)
    subprocess.run(f'gzip -dc "{net}" > "{site}" 2>/dev/null || cp "{net}" "{site}"', shell=True, check=True)
    hd = [int.from_bytes(open(site, 'rb').read(32)[4 * i:4 * i + 4], 'little') for i in range(8)]; h = hd[1]
    nf = [f'-DNUE_H={h}'] + ([f'-DNUE_MB=8', f'-DNUE_L1={hd[4]}', f'-DNUE_L2={hd[5]}', f'-DNUE_MI={hd[6]}'] if hd[0] == 0x5345554E else ['-DNUE_PAIR', f'-DNUE_P1={hd[4]}', f'-DNUE_P2={hd[5]}'] if hd[0] == 0x5045554E else [])
    um, kp = os.path.join(work, 'usimatch'), os.path.join(work, 'kptool')
    subprocess.run(['cc', '-O3', '-DNATIVE'] + nf + (['-DNUE_KB=1'] if len(nf) > 1 else []) + ['-w', '-o', um, os.path.join(HERE, 'usimatch.c')] + mt, check=True)
    subprocess.run(['cc', '-O3', '-DNATIVE', '-DNUE_KB=1'] + nf + ['-w', '-o', kp, os.path.join(SHOGI, 'tools', 'nnue', 'kptool.c')] + mt, check=True)
    return site, um, kp

def play(work, site, um, kp, ms, setA, setB, games, opening_lines, tag, thA=0, thB=0):
    """usimatch plays setA, kptool plays setB; returns a Popen and the file with the openings"""
    f = tempfile.NamedTemporaryFile('w', suffix=f'-{tag}.txt', delete=False); f.write(''.join(opening_lines)); f.close()
    cmd = [um, site, f'{ms}ms', kp, work, str(games), '--openings', f.name, '--opt', f'TimeMs={ms}'] if ms > 0 else [um, site, str(-ms), kp, work, str(games), '--openings', f.name, '--opt', f'Nodes={-ms}']
    thA = thA or THREADS; thB = thB or THREADS
    if max(THREADS, THREADS_VS) > 1: cmd += ['--threads', str(thA), '--opt', f'Threads={thB}']
    for k, v in setA.items(): cmd += ['--param', f'{k}={v}']
    for k, v in setB.items(): cmd += ['--opt', f'Param{k}={v}']
    env = dict(os.environ, KPNET=site)
    return subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, env=env), f.name

YO_OPTS = []   # --micro: EvalDir / FV_SCALE of the opponent
def micro(folder):
    """--micro <folder of nn.bin>: the opponent is YaneuraOu + that net, as yo-gikou.sh OPP=micro builds it in ~/shogi-yo-ours
    (YOWORK): the binary yo-<arch> and the folder eval-<arch>. Run yo-gikou.sh OPP=micro once before."""
    folder = os.path.expanduser(folder); work = os.path.expanduser(os.environ.get('YOWORK', '~/shogi-yo-ours')); arch = 'SFNN_ka2_2048_8_64_progress8'
    tj = os.path.join(folder, 'tag.json')
    if os.path.exists(tj):
        m = re.search(r'"arch"\s*:\s*"([^"]*)"', open(tj).read()); arch = m.group(1) if m else arch
    yo, ed = os.path.join(work, f'yo-{arch}'), os.path.join(work, f'eval-{arch}')
    if not (os.access(yo, os.X_OK) and os.path.exists(os.path.join(ed, 'nn.bin'))):
        sys.exit(f'{yo} or {ed}/nn.bin is missing: run tools/match/yo-gikou.sh with OPP=micro MICRO="{folder}" once (it builds both)')
    YO_OPTS.append(f'EvalDir={ed}')
    eo = os.path.join(folder, 'eval_options.txt')
    if os.path.exists(eo):
        m = re.search(r'^FV_SCALE\s*(\d+)', open(eo).read(), re.M)
        if m: YO_OPTS.append(f'FV_SCALE={m.group(1)}')
    return yo

def play_yo(work, site, um, yo, nodes, yo_nodes, setA, games, opening_lines, tag):
    """usimatch plays setA at <nodes> a move against YaneuraOu's search with our evaluation (--micro: YaneuraOu + micro) at <yo_nodes>"""
    f = tempfile.NamedTemporaryFile('w', suffix=f'-{tag}.txt', delete=False); f.write(''.join(opening_lines)); f.close()
    cmd = [um, site, str(nodes), yo, os.path.dirname(yo), str(games), '--openings', f.name, '--byoyomi', '60000']
    for o in ('BookFile=no_book', 'USI_Hash=64', 'Threads=1', f'NodesLimit={yo_nodes}', 'NetworkDelay=0', 'NetworkDelay2=0', *YO_OPTS): cmd += ['--opt', o]
    for k, v in setA.items(): cmd += ['--param', f'{k}={v}']
    return subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, env=dict(os.environ, OURNET=site, OURSCALE='100')), f.name

def result(p, fname):
    out = p.communicate()[0]; os.unlink(fname)
    w = l = d = 0
    for line in out.splitlines():
        if 'total' in line:
            try:
                t = line[line.index('total'):].split(); w, l, d = int(t[1][1:]), int(t[2][1:]), int(t[3][1:])
            except Exception: pass
    return w, l, d       # from usimatch's side (setA)

def elo(w, l, d):
    n = w + l + d
    if not n: return 'no games finished'
    s = (w + d / 2) / n; v = (w * (1 - s) ** 2 + l * s ** 2 + d * (0.5 - s) ** 2) / n; e = 1.96 * math.sqrt(v / n)
    f = lambda x: -400 * math.log10(1 / min(max(x, 0.001), 0.999) - 1)
    return f'+{w} -{l} ={d}  score {s:.3f}  Elo {f(s):+.0f} ({f(s - e):+.0f} .. {f(s + e):+.0f})'

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('mode', choices=['tune', 'test', 'book', 'clock'])
    ap.add_argument('--work', default=os.path.expanduser('~/shogi-spsa')); ap.add_argument('--ms', type=int, default=0)
    ap.add_argument('--procs', type=int, default=6); ap.add_argument('--iters', type=int, default=600)
    ap.add_argument('--lr', type=float, default=0.5); ap.add_argument('--games', type=int, default=80); ap.add_argument('--set', default='')
    ap.add_argument('--seed', type=int, default=1)
    ap.add_argument('--threads', type=int, default=1, help='both sides search on this many threads (the MT build; since 2026-11-19 its defaults are search v5 with Lazy SMP helpers — search v4 with YBW: 44=0 and its numbers)')
    ap.add_argument('--threads-vs', type=int, default=0, help='test: the threads of the other side (default: --threads). With --vs: what the threads give to one search')
    ap.add_argument('--vs', default='', help='test: the parameters of the other side (default: nothing sent, the engine defaults)')
    ap.add_argument('--fischer', default='', help='clock: main,inc (ms)'); ap.add_argument('--byo', default='', help='clock: main,byoyomi (ms)')
    ap.add_argument('--table', default='v4', choices=sorted(TABLES)); ap.add_argument('--base', default='', help='parameters fixed on both sides in tune, and added to the candidate in test ("44=1,45=1")')
    ap.add_argument('--nodes', type=int, default=0, help='test: nodes per move instead of time (what the node-limited levels see)')
    ap.add_argument('--yo', default='', help="tune / test AGAINST YaneuraOu's search with our evaluation (the binary of tools/match/yo-ours.sh, e.g. ~/shogi-yo-ours/yo-ours): theta+ and theta- each play it, ours at --nodes (default 80000), it at --yo-nodes (40000). What self-play cannot see.")
    ap.add_argument('--micro', default='', help="tune / test AGAINST YaneuraOu + the net in this folder (つようら王11micro: nn.bin, progress.bin), built by yo-gikou.sh OPP=micro. Like --yo, for the pair net (which YaneuraOu's side cannot read).")
    ap.add_argument('--yo-nodes', type=int, default=40000)
    a = ap.parse_args()
    global PARAMS, THREADS, THREADS_VS; PARAMS = TABLES[a.table]; THREADS = a.threads; THREADS_VS = a.threads_vs
    if a.base == 'v9': a.base = V9_BASE   # (search v9: the switches of the start Y2)
    if getattr(a, 'set', None) == 'y2': a.set = Y2
    if a.base == 'v9b': a.base = V9B_BASE
    if a.base == 'v9c': a.base = V9C_BASE
    if a.base == 'v9d': a.base = V9D_BASE
    if a.base == 'v9e': a.base = V9E_BASE
    if getattr(a, 'set', None) and a.set.startswith('y5'): a.set = Y5 + a.set[2:]
    if getattr(a, 'set', None) and a.set.startswith('y6'): a.set = Y6 + a.set[2:]
    if getattr(a, 'set', None) and a.set.startswith('y4'): a.set = Y4 + a.set[2:]   # search v9 after the second round (doc 0.74)
    if getattr(a, 'set', None) and a.set.startswith('y3'): a.set = Y3 + a.set[2:]   # y3 or y3,k=v,..
    base = {int(x.split('=')[0]): int(x.split('=')[1]) for x in a.base.split(',') if x}
    site, um, kp = build(a.work)
    ops = [x for x in open(os.path.join(HERE, 'openings-1000.txt' if a.table in ('v9d', 'v9e') else 'openings.txt')) if len(x) > 3]
    state_f = os.path.join(a.work, 'spsa.json')
    defaults = {k: d for _, k, d, _, _, _ in PARAMS}

    yo = micro(a.micro) if a.micro else os.path.expanduser(a.yo)
    if yo and not a.micro and open(site, 'rb').read(4) == b'NUEP': sys.exit("--yo: YaneuraOu's side cannot read the pair net (NUEP). Use --micro <folder> (YaneuraOu + micro), or NET=.../nnue-s1280.bin.gz")
    if a.mode == 'clock':
        # (2026-12-08) thinking on a clock (engine.c clock_begin, TM): both sides get the same clock, --fischer main,inc or
        # --byo main,byoyomi (ms); --set: the clock constants of the candidate ("" = the defaults), --vs: of the other side
        # ("0=0" = the plain share that was there before); several --vs, apart by "/", are played one after the other.
        tcarg = ['--clock', a.byo] if a.byo else ['--fischer', a.fischer or '5000,100']
        for vs in (a.vs or '0=0').split('/'):
            ps = []; print(f'clock {" ".join(tcarg)}: [{a.set or "defaults"}] vs [{vs or "defaults"}], {a.games * a.procs} games', flush=True)
            for i in range(a.procs):
                r = (i * a.games // 2) % len(ops); f = tempfile.NamedTemporaryFile('w', suffix=f'-c{i}.txt', delete=False); f.write(''.join(ops[r:] + ops[:r])); f.close()
                A, B = (a.set, vs) if i % 2 == 0 else (vs, a.set)
                cmd = [um, site, '100ms', kp, a.work, str(a.games), '--openings', f.name] + tcarg
                for kv in B.split(','):
                    if kv: cmd += ['--opt', 'TM' + kv]
                ps.append(((subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, env=dict(os.environ, KPNET=site, TMSET=A)), f.name), i % 2 == 0))
            W = L = D = T = 0
            for (p, fn), candInUm in ps:
                out = p.communicate()[0]; T += out.count('on time'); p2 = subprocess.Popen(['echo', out], stdout=subprocess.PIPE, text=True); w, l, d = result(p2, fn)
                if candInUm: W += w; L += l
                else: W += l; L += w
                D += d
            print(f'[{a.set or "defaults"}] vs [{vs or "defaults"}]:', elo(W, L, D), f'  (lost on time: {T})', flush=True)
        return
    if a.mode == 'book':
        # (2026-12-08) the site's opening book: the same engine with the book (shogi/book.json, as index.html bookMove():
        # start position, up to 30 moves, a move drawn by its count) against itself without it, at --ms or --nodes a move.
        # The book sits with usimatch's side in half the processes and with kptool's in the other half.
        bk = json.load(open(os.path.join(SHOGI, 'book.json'))); bf = os.path.join(a.work, 'book.tsv')
        with open(bf, 'w') as f:
            for k, e in bk.items(): f.write(k + '\t' + ' '.join(f'{u} {c}' for u, c, *_ in e[:16]) + '\n')
        ms = -a.nodes if a.nodes else (a.ms or 100); ps = []
        print(f'with the book vs without, {ms} ms, {a.games * a.procs} games' if ms > 0 else f'with the book vs without, {-ms} nodes, {a.games * a.procs} games', flush=True)
        kf = os.path.join(a.work, 'book-kifu.txt'); open(kf, 'w').close(); os.environ['KIFU'] = kf     # (to count the different games: the side without the book repeats itself)
        for i in range(a.procs):
            os.environ['BOOK'] = bf; os.environ['BOOKWHO'] = 'us' if i % 2 == 0 else 'them'
            ps.append((play(a.work, site, um, kp, ms - 131 * i if ms < 0 else ms, {}, {}, a.games, [], f'b{i}'), i % 2 == 0))
        os.environ.pop('BOOK'); os.environ.pop('BOOKWHO'); os.environ.pop('KIFU'); W = L = D = 0
        for (p, fn), bookInUm in ps:
            w, l, d = result(p, fn)
            if bookInUm: W += w; L += l
            else: W += l; L += w
            D += d
        gm = [' '.join(x.split()[3:]) for x in open(kf)]; print('with the book vs without:', elo(W, L, D), f'  ({len(set(gm))} different games of {len(gm)})'); return
    if yo and a.mode == 'test':
        nodes = a.nodes or 80000
        if a.set: cand = {int(x.split('=')[0]): int(x.split('=')[1]) for x in a.set.split(',')}
        else: st = json.load(open(state_f)); cand = {k: int(round(st['theta'][n])) for n, k, _, _, _, _ in PARAMS}
        cand = {**base, **cand}; W = L = D = 0; ps = []
        print('candidate:', ','.join(f'{k}={v}' for k, v in cand.items()), f" vs YaneuraOu's search: {nodes} nodes against {a.yo_nodes}, {a.games * a.procs} games", flush=True)
        for i in range(a.procs):
            r = (i * a.games // 2) % len(ops)   # (2026-12-01) our nodes +131 a process, as below: with more games than openings the processes played the SAME games (the 2000-game tests of 11-28 were 200 games ten times)
            ps.append(play_yo(a.work, site, um, yo, nodes + 131 * i, a.yo_nodes, cand, a.games, ops[r:] + ops[:r], f'y{i}'))
        for p, fn in ps: w, l, d = result(p, fn); W += w; L += l; D += d
        print("candidate vs YaneuraOu's search:", elo(W, L, D)); return
    if a.mode == 'test':
        ms = -a.nodes if a.nodes else (a.ms or 300)
        if a.set: cand = {int(x.split('=')[0]): int(x.split('=')[1]) for x in a.set.split(',')}
        else:
            st = json.load(open(state_f)); cand = {k: int(round(st['theta'][n])) for n, k, _, _, _, _ in PARAMS}
        cand = {**base, **cand}; vs = {int(x.split('=')[0]): int(x.split('=')[1]) for x in a.vs.split(',') if x}; tc, tv = a.threads, a.threads_vs or a.threads
        if vs or tv != tc: print(f'the other side: {a.vs or "the defaults"}, {tv} thread(s); the candidate: {tc} thread(s)', flush=True)
        print('candidate:', ', '.join(f'{k}={v}' for k, v in sorted(cand.items())) or '(the defaults)', f' vs the defaults, {ms} ms, {a.games * a.procs} games' if ms > 0 else f' vs the defaults, {-ms} nodes, {a.games * a.procs} games', flush=True)
        ps = []
        for i in range(a.procs):
            r = (i * a.games // 2) % len(ops); lines = ops[r:] + ops[:r]
            A, B = (cand, vs) if i % 2 == 0 else (vs, cand)          # the candidate sits in usimatch in half the processes
            # (the other side: the engine's own defaults, nothing sent)
            # nodes per move: each process a little more (+131 each). The search is deterministic, and the 100 openings give
            # only 100 different pairs of games: without this, processes with the same openings would play the same games.
            ps.append((play(a.work, site, um, kp, ms - 131 * i if ms < 0 else ms, A, B, a.games, lines, f't{i}', *((tc, tv) if i % 2 == 0 else (tv, tc))), i % 2 == 0))
        W = L = D = 0
        for (p, fn), candInUm in ps:
            w, l, d = result(p, fn)
            if candInUm: W += w; L += l
            else: W += l; L += w
            D += d
        print('candidate vs defaults:', elo(W, L, D)); return

    ms = -a.nodes if a.nodes else (a.ms or 100)
    st = None
    if os.path.exists(state_f):
        st = json.load(open(state_f))
        if set(st['theta']) != {n for n, *_ in PARAMS}:   # left by a run with another --table: keep it aside and start anew
            old = state_f + '.old-%d' % int(time.time()); os.replace(state_f, old); print(f'the saved state is of another table: moved to {old}, starting from iteration 0', flush=True); st = None
        else: print(f'resume at iteration {st["it"]}', flush=True)
    if st is None: st = {'it': 0, 'theta': {n: float(d) for n, _, d, _, _, _ in PARAMS}, 'games': 0}
    rng = random.Random(a.seed + st['it']); last_line = None
    t0 = time.time()
    try:
        while st['it'] < a.iters:
            it = st['it']; lr = a.lr / (1 + it / (a.iters / 4)) ** 0.602
            sign = {n: rng.choice((-1, 1)) for n, *_ in PARAMS}
            plus, minus = {}, {}
            for n, k, _, lo, hi, c in PARAMS:
                plus[k] = int(round(min(hi, max(lo, st['theta'][n] + c * sign[n])))); minus[k] = int(round(min(hi, max(lo, st['theta'][n] - c * sign[n]))))
            plus = {**base, **plus}; minus = {**base, **minus}
            ps = []
            for i in range(a.procs):
                line = [rng.choice(ops)]
                if yo:      # both settings against YaneuraOu's search, the same opening (2 games each): half the processes each
                    line = line if i % 2 == 0 else last_line; last_line = line
                    ps.append((play_yo(a.work, site, um, yo, a.nodes or 80000, a.yo_nodes, plus if i % 2 == 0 else minus, 2, line, f's{i}'), 1 if i % 2 == 0 else -1))
                elif i % 2 == 0: ps.append((play(a.work, site, um, kp, ms, plus, minus, 2, line, f's{i}'), 1))
                else: ps.append((play(a.work, site, um, kp, ms, minus, plus, 2, line, f's{i}'), -1))
            net = n_g = 0
            for (p, fn), sg in ps:
                w, l, d = result(p, fn); net += sg * (w - l); n_g += w + l + d
            if n_g:
                g = net / n_g                                   # > 0: theta+ did better
                for n, k, _, lo, hi, c in PARAMS:
                    st['theta'][n] = min(hi, max(lo, st['theta'][n] + lr * c * sign[n] * g * a.procs / 6))
            st['it'] = it + 1; st['games'] += n_g
            json.dump(st, open(state_f + '.tmp', 'w')); os.replace(state_f + '.tmp', state_f)
            el = time.time() - t0
            print(f'{st["it"]}/{a.iters}  games {st["games"]}  (+ {net:+d})  ' + '  '.join(f'{n} {st["theta"][n]:.1f}' for n, *_ in PARAMS), flush=True)
    except KeyboardInterrupt:
        print('\nstopped (the same command continues)')
    print('now: ' + ','.join([f'{k}={v}' for k, v in base.items()] + [f'{k}={int(round(st["theta"][n]))}' for n, k, *_ in PARAMS]))

if __name__ == '__main__':
    main()
