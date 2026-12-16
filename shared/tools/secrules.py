#!/usr/bin/env python3
"""Generates <game>/database.rules.json for every online board game (anti-tamper rules, shared/onlinesec.js is the client side).

    python3 shared/tools/secrules.py            # writes all rule files
    python3 shared/tools/secrules.py --check    # only reports files that differ

The rules use the Realtime Database rules language only (Spark plan). What they enforce:
  * players/<uid>: created at the default rating only; rating / games / wins / losses / draws change only together with a
    settlement of the game in open/<uid> (a rated game this uid played, finished, result agreed or decided by resign / timeout /
    abandon / agreed draw), Elo delta bounded by K (halved when the opponent has played < 3 rated games), games + 1, the pair
    counter pc/<uid>/<opp> (max 3 rated settlements per opponent and UTC day) incremented in the same write, open/<uid> cleared.
  * games/<gid>: written by the two participants only; b / w / rated / created / time control / variant / names / ratings
    immutable; moves append-only and only while in play; t is the server time of every action; the mover's clock is charged
    (it can not give itself time); strict turn order where the game alternates; status leaves 'play' once (resign by the loser
    itself, timeout / abandon checked against server time, draw only by accepting the opponent's offer); res/<uid> (each side's
    own result report) and j/<uid> (joined) are write-once and only by their owner.
  * rated games can only be created between two players who are both in the lobby, without an unsettled rated game, with their
    current ratings, and the creator must link the game to both players (open/<uid>) in the same write.
  * chat: one message per 3 s per uid (chatLast/<uid>, server time); presence / lobby / rooms / profiles: own uid, size limits.
  * stale presence / lobby / rooms records (owner gone without its disconnect handler, heartbeat too old) may be deleted by anyone.
Keep the K table, INITIAL and time controls here in sync with <game>/online.js.
"""
import json, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# a game id → its folder (since 2026-12-11 most games live in a category folder: board/reversi …; the table of 404.html)
import re as _re
MOVED = dict(_re.findall(r"'([a-z0-9-]+)': '([a-z]+/[a-z0-9-]+)'", open(os.path.join(ROOT, '404.html'), encoding='utf8').read()))

SLACK = 5000            # latency allowance (ms) for clock checks
FB = 300000             # a lone result report becomes final after 5 min when the opponent is gone (or never answered)
STALE = 3 * 3600000     # a rated game nobody can settle any more is void after 3 h
PAIR_MAX = 3            # rated settlements per opponent and UTC day
DAY = 86400000
INITIAL = 1500
LIVE_STALE = 180000     # rooms / lobby: heartbeat (hb) older than this = owner gone, anyone may delete the record
LEGACY_STALE = 3600000  # the same for records without hb (older clients), by created / since
ROOM_EXPIRED = 60000    # an unjoined room this long past its expiry may be deleted by anyone
PRES_GONE = 300000      # presence: t older than this = owner gone

# Shared projects (2026-11-16, claude/online-security-setup.md): the Spark plan limits the number of projects, so the games are
# grouped by family into a few databases. host = (host game, node): the game has no rules file of its own; its rules are written
# into <host game>/database.rules.json under <node>/ (the page sets window.FIREBASE_ROOT = '<node>/'; Alquerque: OL_DB_PREFIX).
# The host game keeps its data at the root. At most MAX_SHARED games per database (the published rules must stay under 256 KiB;
# one game is about 45 KB). Groups: shogi ← chess, xiangqi, janggi · reversi ← go, gomoku, hex · checkers ← ugolki, fanorona,
# alquerque · tafl ← agon, latrunculi, foxgeese (full: 4) · backgammon ← ur, senet, icereversi (full: 4) ·
# reversi ← go, gomoku, hex, molereversi (full: 5, MAX_OF) ·
# morris ← mancala, connect4, dots · konane ← amazons, ludo, golf, uttt (full: 5, MAX_OF).
MAX_SHARED = 4
# (2026-12-09) konane-multiplay holds a 5th game, Ultimate Tic-Tac-Toe (ユーザーが Konane-Group の DB を指定): its rules stay under
# 95 % of the limit (minified about 231 KB). Exceptions to MAX_SHARED / the 90 % margin go here: host → (games, share of RULES_MAX).
MAX_OF = {'konane': (5, 0.95),
          # (2026-12-16) every database held 4 games: モグラたたきリバーシ goes to the lightest one, the Reversi project (a reversi too)
          'reversi': (5, 0.95)}
RULES_MAX = 256 * 1024
# Host-only databases (2026-11-16): a project whose root has no game — only the nodes of the games that name it as their host.
# name → the rules file to paste (written like the hosts' <game>/database.rules.json). 'flick' = connect4-multiplay re-used
# for the flick games (board/carrom/, board/crokinole/, board/botao/, card/domino/, board/golf/; claude/online-security-setup.md 0.0).
HOSTS = {'flick': 'shared/flick.database.rules.json'}

# per game: first = field of the side that moves first; alt = strict alternation of moves; tckey = record field naming the
# time control; tcs = {key: (main, byo, inc)}; legacy_byo = per-move limit of records without a time control (None: none);
# free = free seconds per action (backgammon delay); extra immutable primitive fields; draw / abandon = statuses offered;
# hist = players/<uid>/hist entries; moves_max = max length of the move record;
# nt = the record names the player to move next (games with extra turns: turn order and timeout / abandon claims follow it);
# dkey = sync/<uid>/k holds the player's private dice key (games with commit–reveal dice);
# rt = a real-time game without turns (モグラたたきリバーシ, board/molereversi/sync.js): moves stays '' — each side appends its whacks
# (6-character tokens: frame + square) to its own string hb / hw, no clocks; t / lm change only by the abandon ping (an absent
# opponent: 45 s, then 'abandon'); no timeout; the result is agreed by both reports ('over').
GAMES = {
    # reversi / shogi: 'fis' = Fischer 5 min + 10 s per move (2026-11-08); fisprobe adds the readable node secf, by which the
    # clients know that these rules accept it (with the older rules they do not offer it)
    'reversi': dict(first='b', alt=False, tckey='tc', tcs={'fast': (300000, 30000, 0), 'long': (600000, 30000, 0), 'blitz': (0, 30000, 0), 'fis': (300000, 0, 10000)},
                    legacy_byo=90000, free=0, imm=['tc'], draw=False, abandon=False, hist=False, moves_max=400, bg=False, fisprobe=True),
    # shogi: 種目 (2026-11-12) — v = the variant (absent = the standard game, for older clients), sd = the seed of ランダム将棋's start
    'shogi': dict(first='b', alt=True, tckey='tc', tcs={'fast': (300000, 30000, 0), 'long': (600000, 30000, 0), 'blitz': (0, 30000, 0), 'fis': (300000, 0, 10000)},
                  legacy_byo=90000, free=0, imm=['tc', 'v', 'sd'], draw=False, abandon=False, hist=False, moves_max=4000, bg=False, fisprobe=True,
                  variant=('v', ['random', 'nigyoku', 'heian9', 'heian98', 'heian8', 'mini', 'judkins', 'goro', 'micro', 'hasami'], True)),
    'chess': dict(host=('shogi', 'chess'), first='w', alt=True, tckey='tc', tcs={'blitz': (180000, 0, 2000), 'rapid': (600000, 0, 5000), 'classical': (900000, 0, 10000)},
                  legacy_byo=None, free=0, imm=['tc'], draw=True, abandon=False, hist=False, moves_max=6000, bg=False),
    'gomoku': dict(host=('reversi', 'gomoku'), first='w', alt=True, tckey='tc', tcs={'blitz': (180000, 0, 2000), 'rapid': (600000, 0, 5000), 'classical': (900000, 0, 10000)},
                   legacy_byo=None, free=0, imm=['tc'], draw=False, abandon=False, hist=False, moves_max=6000, bg=False),
    'checkers': dict(first='b', alt=True, tckey='tc', tcs={'english': (300000, 0, 5000)}, legacy_byo=None, free=0, imm=['tc', 'v'],
                     draw=True, abandon=True, hist=True, moves_max=6000, bg=False, variant=('v', ['english'])),
    'tafl': dict(first='b', alt=True, tckey='tc', tcs={'copenhagen': (600000, 0, 5000), 'brandubh': (300000, 0, 3000), 'tablut': (420000, 0, 4000)},
                 legacy_byo=None, free=0, imm=['tc', 'v'], draw=True, abandon=True, hist=True, moves_max=6000, bg=False,
                 variant=('v', ['copenhagen', 'brandubh', 'tablut'])),
    'morris': dict(first='b', alt=True, tckey='tc', tcs={'nine': (300000, 0, 5000), 'twelve': (360000, 0, 5000), 'six': (180000, 0, 3000)},
                   legacy_byo=None, free=0, imm=['tc', 'v'], draw=True, abandon=True, hist=True, moves_max=6000, bg=False,
                   variant=('v', ['six', 'nine', 'twelve'])),
    # Go: v = board size; moves are 2 characters each (pass '__'); no draw offers (komi 6.5 online); the game ends by two passes
    # and is settled as status 'over' with win / why 'score' / pts / dead (both clients count; the res reports must agree)
    'go': dict(host=('reversi', 'go'), first='b', alt=True, tckey='tc', tcs={'9': (300000, 0, 5000), '13': (600000, 0, 10000), '19': (1200000, 0, 15000)},
               legacy_byo=None, free=0, imm=['tc', 'v'], draw=False, abandon=True, hist=True, moves_max=3000, bg=False,
               variant=('v', ['9', '13', '19'])),
    'dots': dict(host=('morris', 'dots'), first='b', alt=False, tckey='tc', tcs={'s3': (60000, 0, 3000), 's4': (120000, 0, 3000), 's5': (180000, 0, 3000)},
                 legacy_byo=None, free=0, imm=['tc', 'n'], draw=False, abandon=False, hist=False, moves_max=400, bg=False),
    'connect4': dict(host=('morris', 'connect4'), first='b', alt=True, tckey='tc', tcs={'std': (120000, 0, 3000)}, legacy_byo=None, free=0, imm=['tc', 'v'],
                     draw=True, abandon=True, hist=True, moves_max=42, bg=False, variant=('v', ['std'])),
    'backgammon': dict(first=None, alt=False, tckey='f', tcs={'g1': (180000, 0, 0), 'm3': (360000, 0, 0), 'm5': (600000, 0, 0), 'm7': (840000, 0, 0)},
                       legacy_byo=None, free=12000, imm=['f', 'ml', 'cube', 'cr', 'cu', 'gi', 'mid', 'pv'], draw=False, abandon=True,
                       hist=True, moves_max=20000, bg=True),
    'mancala': dict(host=('morris', 'mancala'), first='b', alt=False, nt=True, tckey='tc', tcs={r + n: ((300000 if n == '6' else 180000), 0, 0) for r in ('kalah', 'basic', 'easy', 'sunka') for n in ('4', '6')},
                    legacy_byo=None, free=5000, imm=['tc', 'v'], draw=False, abandon=True, hist=True, moves_max=2000, bg=False,
                    variant=('v', [r + n for r in ('kalah', 'basic', 'easy', 'sunka') for n in ('4', '6')])),
    # Xiangqi: one time control (10 min + 5 s); b = red (moves first). Was a hand-edited copy of the checkers file (wrong clock limits)
    'xiangqi': dict(host=('shogi', 'xiangqi'), first='b', alt=True, tckey='tc', tcs={'standard': (600000, 0, 5000)}, legacy_byo=None, free=0, imm=['tc', 'v'],
                    draw=True, abandon=True, hist=True, moves_max=6000, bg=False, variant=('v', ['standard'])),
    # Janggi: the same settings as Xiangqi (was board/janggi/tools/make_rules.py, a copy of the Xiangqi rules under board/janggi/)
    'janggi': dict(host=('shogi', 'janggi'), first='b', alt=True, tckey='tc', tcs={'standard': (600000, 0, 5000)}, legacy_byo=None, free=0, imm=['tc', 'v'],
                    draw=True, abandon=True, hist=True, moves_max=6000, bg=False, variant=('v', ['standard'])),
    # Hex: v = board size ('s9' / 's11' / 's13', swap rule always on); moves are 2 characters each (swap 'P_'); no draws
    'hex': dict(host=('reversi', 'hex'), first='b', alt=True, tckey='tc', tcs={'s9': (180000, 0, 3000), 's11': (300000, 0, 5000), 's13': (420000, 0, 5000)},
                legacy_byo=None, free=0, imm=['tc', 'v'], draw=False, abandon=True, hist=True, moves_max=400, bg=False,
                variant=('v', ['s9', 's11', 's13'])),
    # Fanorona: v = board ('sivy' 9x5 Fanoron-Tsivy, 'dimy' 5x5, 'telo' 3x3); b = White (moves first)
    'fanorona': dict(host=('checkers', 'fanorona'), first='b', alt=True, tckey='tc', tcs={'sivy': (480000, 0, 5000), 'dimy': (240000, 0, 3000), 'telo': (120000, 0, 2000)},
                     legacy_byo=None, free=0, imm=['tc', 'v'], draw=True, abandon=True, hist=True, moves_max=6000, bg=False,
                     variant=('v', ['sivy', 'dimy', 'telo'])),
    # Ugolki: v = tc = 'c33' / 'c34' / 'c44' / 'diag'; b = the first player (White); moves are 3 K64 chars each
    'ugolki': dict(host=('checkers', 'ugolki'), first='b', alt=True, tckey='tc', tcs={'c33': (300000, 0, 5000), 'c34': (300000, 0, 5000), 'c44': (420000, 0, 5000), 'diag': (300000, 0, 5000)},
                   legacy_byo=None, free=0, imm=['tc', 'v'], draw=True, abandon=True, hist=True, moves_max=6000, bg=False,
                   variant=('v', ['c33', 'c34', 'c44', 'diag'])),
    # Kōnane: own project "konane-multiplay"; v = tc = 's8' / 's6' (10x10 is offline only); b = Black (moves first);
    # moves are 3 K64 chars each (the two opening removals are from = to); no draws
    'konane': dict(first='b', alt=True, tckey='tc', tcs={'s8': (300000, 0, 5000), 's6': (180000, 0, 3000)},
                   legacy_byo=None, free=0, imm=['tc', 'v'], draw=False, abandon=True, hist=True, moves_max=600, bg=False,
                   variant=('v', ['s8', 's6'])),
    # Amazons: under the node board/amazons/ of the Kōnane project (konane-multiplay); v = tc = 'std' (10x10, the only board);
    # b = White (moves first); moves are 6 K64 chars each (from, to, arrow: two chars per square 0–99); at most 92 moves; no draws
    'amazons': dict(host=('konane', 'amazons'), first='b', alt=True, tckey='tc', tcs={'std': (600000, 0, 5000)},
                    legacy_byo=None, free=0, imm=['tc', 'v'], draw=False, abandon=True, hist=True, moves_max=600, bg=False,
                    variant=('v', ['std'])),
    # Ultimate Tic-Tac-Toe (2026-12-09): under the node board/uttt/ of the Kōnane project (the 5th game there, see MAX_OF); v = tc = 'std'
    # (5 min + 3 s); b = X (moves first); moves are 2 K64 chars each (the cell 0–80); o = a room game's rule ("fc=0;tie=1;cnt=0",
    # fixed for the game). A game drawn on the board is 'over' with 0.5 + 0.5 (no draw offers).
    'uttt': dict(host=('konane', 'uttt'), first='b', alt=True, tckey='tc', tcs={'std': (300000, 0, 3000)},
                 legacy_byo=None, free=0, imm=['tc', 'v', 'o'], draw=False, abandon=True, hist=True, moves_max=200, bg=False,
                 variant=('v', ['std'])),
    # Agon: v = tc = 'std' / 'place'; b = the first player (White); moves are 3 K64 chars each (pass //4)
    'agon': dict(host=('tafl', 'agon'), first='b', alt=True, tckey='tc', tcs={'std': (420000, 0, 5000), 'place': (480000, 0, 5000)},
                 legacy_byo=None, free=0, imm=['tc', 'v'], draw=True, abandon=True, hist=True, moves_max=6000, bg=False,
                 variant=('v', ['std', 'place'])),
    # Ludus latrunculorum (2026-11-19): under the node board/latrunculi/ of the Tafl project; v = tc = 'seneca' / 'piso' / 'quintana';
    # b = Black (moves first; the placing phase alternates too); moves are 3 K64 chars each (from, to, the index among the legal
    # moves with that from / to — the removal of a turned-over counter is part of a move); a game can end drawn; draw offers (2026-11-19)
    'latrunculi': dict(host=('tafl', 'latrunculi'), first='b', alt=True, tckey='tc', tcs={'seneca': (480000, 0, 5000), 'piso': (480000, 0, 5000), 'quintana': (420000, 0, 5000)},
                       legacy_byo=None, free=0, imm=['tc', 'v'], draw=True, abandon=True, hist=True, moves_max=6000, bg=False,
                       variant=('v', ['seneca', 'piso', 'quintana'])),
    # Fox and Geese (2026-11-19): under the node board/foxgeese/ of the Tafl project; v = tc = 'g15' / 'g17' / 'g13' / 'g13n';
    # b = the fox (moves first online, the default quiet limit); moves are 3 K64 chars each (a multiple jump is one move); no draws by the rules, draw offers (2026-11-19)
    'foxgeese': dict(host=('tafl', 'foxgeese'), first='b', alt=True, tckey='tc', tcs={'g15': (300000, 0, 5000), 'g17': (300000, 0, 5000), 'g13': (300000, 0, 5000), 'g13n': (300000, 0, 5000)},
                     legacy_byo=None, free=0, imm=['tc', 'v'], draw=True, abandon=True, hist=True, moves_max=6000, bg=False,
                     variant=('v', ['g15', 'g17', 'g13', 'g13n'])),
    # Royal Game of Ur: v = tc = 'finkel' / 'blitz' / 'masters'; b = Light (moves first). Extra turns
    # (rosettes, blitz captures) and the dice commit–reveal tokens (the side not to move reveals first): nt names the next writer;
    # every action has 30 s (free) and no reserve; dkey: sync/<uid>/k keeps the private dice key (as backgammon)
    'ur': dict(host=('backgammon', 'ur'), first='b', alt=False, nt=True, dkey=True, tckey='tc', tcs={'finkel': (0, 0, 0), 'blitz': (0, 0, 0), 'masters': (0, 0, 0)},
               legacy_byo=None, free=30000, imm=['tc', 'v'], draw=False, abandon=True, hist=True, moves_max=30000, bg=False,
               variant=('v', ['finkel', 'blitz', 'masters'])),
    # Senet: v = tc = 'std' (5 pieces) / 'long' (7); b = Light (moves first). As ur: extra throws
    # (1 / 4 / 5) and the stick commit–reveal tokens: nt names the next writer; every action has 30 s (free), no reserve; dkey
    'senet': dict(host=('backgammon', 'senet'), first='b', alt=False, nt=True, dkey=True, tckey='tc', tcs={'std': (0, 0, 0), 'long': (0, 0, 0)},
                  legacy_byo=None, free=30000, imm=['tc', 'v'], draw=False, abandon=True, hist=True, moves_max=30000, bg=False,
                  variant=('v', ['std', 'long'])),
    # カーリングリバーシ (2026-12-09, atlas/games/icereversi.js + atlas/online3d.js): under the node board/icereversi/ of the Backgammon project
    # (the place kept for Patolli, whose online play is not made). As the flick games: the flicker's client is authoritative — every
    # flick is a token with the resulting state (s, state=True); nt = the next flicker (the order is ABBA: black, white, white, black…).
    # Time (2026-12-09 ユーザー「持ち時間は短め＋フィッシャータイプで良い」): a reserve with an increment per flick — f2 = 2 min + 5 s,
    # f1 = 1 min + 3 s; the first 8 s of every turn are free (the opponent's flick plays back on the screen). v = tc. Ties: 'over' 0.5 + 0.5.
    'icereversi': dict(host=('backgammon', 'icereversi'), first='b', alt=False, nt=True, tckey='tc', tcs={'f2': (120000, 0, 5000), 'f1': (60000, 0, 3000)},
                       legacy_byo=None, free=8000, imm=['tc', 'v', 'k'], draw=False, abandon=True, hist=True, moves_max=4000, bg=False,
                       variant=('v', ['f2', 'f1']), state=True),
    # Ludo & Pachisi (two players only): under the node board/ludo/ of the Kōnane project. v = tc = 'ludo' / 'pachisi'; b = seat 0
    # (moves first). As ur: extra throws (Ludo: a 6, a capture, a piece home; Pachisi: graces, captures) and the dice / cowrie
    # commit–reveal tokens: nt names the next writer; every action has 30 s (free), no reserve; dkey. A Pachisi game takes up to
    # ~800 throws (~37 characters each)
    'ludo': dict(host=('konane', 'ludo'), first='b', alt=False, nt=True, dkey=True, tckey='tc', tcs={'ludo': (0, 0, 0), 'pachisi': (0, 0, 0)},
                 legacy_byo=None, free=30000, imm=['tc', 'v'], draw=False, abandon=True, hist=True, moves_max=60000, bg=False,
                 variant=('v', ['ludo', 'pachisi'])),
    # Alquerque: under the node alq/ of the Checkers project (its own players / ratings / lobby / games; the page reuses the
    # board/fanorona/ scripts with window.OL_DB_PREFIX = 'alq/'): v = 'alq'; b = the first player
    'alquerque': dict(host=('checkers', 'alq'), first='b', alt=True, tckey='tc', tcs={'alq': (300000, 0, 5000), 'alqf': (300000, 0, 5000)}, legacy_byo=None, free=0, imm=['tc', 'v'],
                      draw=True, abandon=True, hist=True, moves_max=6000, bg=False, variant=('v', ['alq', 'alqf'])),
    # Flick games (2026-11-16): Carrom and Crokinole, the 3D-only titles (atlas/games/<id>.js + atlas/online3d.js). A database of their own
    # with no game at the root (HOSTS 'flick': the re-used project connect4-multiplay). The shooter's client is authoritative: every
    # action appends its shot to moves and writes the resulting state (s, a JSON string) in the same write — s changes only together
    # with a move (state=True). Extra turns (carrom: your own man in; crokinole: rounds) → nt names the next writer. Every shot has
    # 45 s (free), no reserve. v = tc = the game length (carrom b1 / m25, crokinole r4 / p100); k = the men's scale both clients use
    # (carrom on phones 1.35, CarromEngine.setScale), immutable. Draws: a crokinole game tied after 8 rounds ends 'over' with 0.5 + 0.5.
    'carrom': dict(host=('flick', 'carrom'), first='b', alt=False, nt=True, tckey='tc', tcs={'b1': (0, 0, 0), 'm25': (0, 0, 0)},
                   legacy_byo=None, free=45000, imm=['tc', 'v', 'k'], draw=False, abandon=True, hist=True, moves_max=20000, bg=False,
                   variant=('v', ['b1', 'm25']), state=True),
    'crokinole': dict(host=('flick', 'crokinole'), first='b', alt=False, nt=True, tckey='tc', tcs={'r4': (0, 0, 0), 'p100': (0, 0, 0)},
                      legacy_byo=None, free=45000, imm=['tc', 'v', 'k'], draw=False, abandon=True, hist=True, moves_max=20000, bg=False,
                      variant=('v', ['r4', 'p100']), state=True),
    # Futebol de Botão (2026-11-17, atlas/games/botao.js): every action is a token — a flick, a shot call, the defender's keeper —
    # with the resulting state; nt = the side to act next (the defender after a call). v = tc = m50 (halves of 50 flicks, may end
    # level: 'over' with 0.5 + 0.5) / g3 (first to 3 goals). No PK shoot-out online.
    'botao': dict(host=('flick', 'botao'), first='b', alt=False, nt=True, tckey='tc', tcs={'m50': (0, 0, 0), 'g3': (0, 0, 0)},
                  legacy_byo=None, free=45000, imm=['tc', 'v', 'k'], draw=False, abandon=True, hist=True, moves_max=20000, bg=False,
                  variant=('v', ['m50', 'g3']), state=True),
    # Table golf (2026-12-04, atlas/games/golf.js): stroke play, the ball farthest from the cup plays next — nt names the next writer.
    # Every flick is a token with the resulting match state (s). v = tc = h3 (3 holes) / h9 (9 holes); the course and the holes come
    # from the game id (both clients). Ties are possible: 'over' with 0.5 + 0.5. 45 s per flick.
    'golf': dict(host=('konane', 'golf'), first='b', alt=False, nt=True, tckey='tc', tcs={'h3': (0, 0, 0), 'h9': (0, 0, 0)},
                 legacy_byo=None, free=45000, imm=['tc', 'v', 'k'], draw=False, abandon=True, hist=True, moves_max=20000, bg=False,
                 variant=('v', ['h3', 'h9']), state=True),
    # Dominoes (2026-12-01, atlas/games/domino.js + card/domino/mpgame.js): two players, hidden tiles dealt by mental poker
    # (card/domino/mpdeal.js). moves holds short tokens only; nt = the next writer (the deal and the draws need the other side's
    # message, the protocol names it). The long messages (encrypted decks, peels, keys) go to xs/<gid>/<i> — write-once, by a
    # player of that game while it is in play, readable by its two players only (xs=True). s = the public score (state=True).
    # v = tc = d100 (Draw to 100) / b100 (Block to 100) / f150 (All Fives to 150). 45 s per action.
    'domino': dict(host=('flick', 'domino'), first='b', alt=False, nt=True, tckey='tc', tcs={'d100': (0, 0, 0), 'b100': (0, 0, 0), 'f150': (0, 0, 0)},
                   legacy_byo=None, free=45000, imm=['tc', 'v', 'k'], draw=False, abandon=True, hist=True, moves_max=20000, bg=False,
                   variant=('v', ['d100', 'b100', 'f150']), state=True, xs=True),
    # モグラたたきリバーシ (2026-12-16, atlas/games/molereversi.js): real time, no turns (rt, see above). Under the node molereversi/
    # of the Reversi project (reversi-multiplay). v = tc = 'std' (no time control; the board / size / speed come from the room or the
    # game id). A game lasts 2–4 minutes: 12000 characters = 2000 whacks a side.
    'molereversi': dict(host=('reversi', 'molereversi'), first='b', alt=False, tckey='tc', tcs={'std': (0, 0, 0)},
                        legacy_byo=None, free=0, imm=['tc', 'v', 'o'], draw=False, abandon=True, hist=True, moves_max=12000, bg=False,
                        variant=('v', ['std']), rt=True),
}
XS_MAX = 24000          # one message of the dominoes' hidden deal (an encrypted deck of 28 + 7 peels: about 18 KB)


def q(s):
    return "'" + s + "'"


def tern(key, mapping, default):
    """(key === 'a' ? A : key === 'b' ? B : default)"""
    out = str(default)
    for k, v in reversed(list(mapping.items())):
        out = f"{key} === {q(k)} ? {v} : {out}"
    return '(' + out + ')'


def AND(*xs):
    return '(' + ' && '.join(x for x in xs if x) + ')'


def OR(*xs):
    return '(' + ' || '.join(x for x in xs if x) + ')'


def num(node, c):
    """counter value of an old record (missing = 0)"""
    return f"({node}.child('{c}').isNumber() ? {node}.child('{c}').val() : 0)"


def build(name, P):
    NR = 'newData.parent().parent()'                     # new root, seen from players/$uid, open/$uid, lobby/$uid
    TCK = P['tckey']

    # ------------------------------------------------------------------ outcome of game G for uid U (mirrored in shared/onlinesec.js)
    def outcome(G, U):
        st = f"{G}.child('status').val()"
        opp = f"({G}.child('b').val() === {U} ? {G}.child('w').val() : {G}.child('b').val())"
        loser = f"{G}.child('loser').val()"
        j = lambda u: f"{G}.child('j').child({u}).exists()"
        res = lambda u: f"{G}.child('res').child({u})"
        rs = lambda u: f"{res(u)}.child('s').val()"
        rt = lambda u: f"{res(u)}.child('t').val()"
        done = f"{G}.child('mo').val() === true" if P['bg'] else None
        forced = OR(f"{st} === 'timeout'", f"{st} === 'abandon'") if P['abandon'] else f"{st} === 'timeout'"

        def over_is(x):
            both = AND(f"{res(U)}.exists()", f"{res(opp)}.exists()", f"{rs(U)} + {rs(opp)} === 1", f"{rs(U)} === {x}")
            mine = AND(f"{res(U)}.exists()", f"!{res(opp)}.exists()", f"{rs(U)} === {x}", f"now - {rt(U)} > {FB}", j(opp),
                       f"!root.child('presence').child({opp}).exists()")
            theirs = AND(f"!{res(U)}.exists()", f"{res(opp)}.exists()", f"1 - {rs(opp)} === {x}", f"now - {rt(opp)} > {FB}", j(U))
            return AND(f"{st} === 'over'", done, OR(both, mine, theirs))

        win = OR(AND(f"{st} === 'resign'", f"{loser} !== {U}"),
                 AND(forced, f"{loser} !== {U}", f"{G}.child('draw').val() !== true", j(loser)),
                 over_is(1))
        loss = OR(AND(f"{st} === 'resign'", f"{loser} === {U}"),
                  AND(forced, f"{loser} === {U}", f"{G}.child('draw').val() !== true", j(loser)),
                  over_is(0))
        draw = OR(AND(forced, f"{G}.child('draw').val() === true", j(loser)),
                  f"{st} === 'draw'" if P['draw'] else None,
                  over_is(0.5))
        pc = f"root.child('pc').child({U}).child({opp})"
        void = OR(f"!{G}.exists()", f"{G}.child('rated').val() !== true",
                  AND(f"{G}.child('b').val() !== {U}", f"{G}.child('w').val() !== {U}"),
                  AND(forced, f"!{j(loser)}"),
                  AND(f"{st} === 'over'", OR(AND(f"{res(U)}.exists()", f"{res(opp)}.exists()", f"{rs(U)} + {rs(opp)} !== 1"),
                                             AND(f"!{j(U)}", f"!{res(U)}.exists()"),
                                             AND(f"!{j(opp)}", f"!{res(opp)}.exists()"))),
                  AND(f"now - {G}.child('t').val() > {STALE}",
                      OR(f"{st} === 'play'", AND(f"{st} === 'over'", f"!{res(U)}.exists()", f"!{res(opp)}.exists()"),
                         AND(f"{st} === 'over'", f"{G}.child('mo').val() !== true") if P['bg'] else None)),
                  AND(f"{pc}.child('n').val() >= {PAIR_MAX}", f"{pc}.child('d').val() * {DAY} <= now", f"now < ({pc}.child('d').val() + 1) * {DAY}"))
        return dict(win=win, loss=loss, draw=draw, void=void, opp=opp)

    # ------------------------------------------------------------------ players
    G = "root.child('games').child(newData.child('last').val())"
    O = outcome(G, '$uid')
    pg = num('data', 'games')
    K = f"({pg} < 10 ? 40 : {pg} < 30 ? 32 : 24)"
    KH = f"({pg} < 10 ? 20 : {pg} < 30 ? 16 : 12)"
    oppg = f"root.child('players').child({O['opp']}).child('games')"
    KK = f"({oppg}.isNumber() && {oppg}.val() >= 3 ? {K} : {KH})"
    D = "(newData.child('rating').val() - data.child('rating').val())"
    cnt = lambda c, plus: f"newData.child('{c}').val() === {num('data', c)}{' + 1' if plus else ''}"
    npc = f"{NR}.child('pc').child($uid).child({O['opp']})"
    opc = f"root.child('pc').child($uid).child({O['opp']})"
    settle = AND(
        "newData.child('last').isString()",
        "root.child('open').child($uid).val() === newData.child('last').val()",
        f"!{NR}.child('open').child($uid).exists()",
        f"newData.child('games').val() === {pg} + 1",
        f"{npc}.child('n').val() <= {PAIR_MAX}",
        f"({npc}.child('d').val() === {opc}.child('d').val() ? {npc}.child('n').val() === {opc}.child('n').val() + 1 : {npc}.child('n').val() === 1)",
        OR(AND(O['win'], f"{D} >= 0", f"{D} <= {KK}", cnt('wins', True), cnt('losses', False), cnt('draws', False)),
           AND(O['loss'], f"{D} <= 0", f"{D} >= -{KK}", cnt('wins', False), cnt('losses', True), cnt('draws', False)),
           AND(O['draw'], f"{D} >= -{KK}", f"{D} <= {KK}", cnt('wins', False), cnt('losses', False), cnt('draws', True))))
    same = lambda c: OR(f"newData.child('{c}').val() === data.child('{c}').val()", AND(f"!data.child('{c}').exists()", f"newData.child('{c}').val() === 0"))
    # a plain update (name, unrated game noted in `last`) keeps every counter, and can not point `last` at the unsettled game
    unchanged = AND("newData.child('rating').val() === data.child('rating').val()", same('games'), same('wins'), same('losses'), same('draws'),
                    "(newData.child('last').val() === data.child('last').val() || newData.child('last').val() !== root.child('open').child($uid).val())")
    zero = lambda c: OR(f"!newData.child('{c}').exists()", f"newData.child('{c}').val() === 0")
    create = AND(f"newData.child('rating').val() === {INITIAL}", zero('games'), zero('wins'), zero('losses'), zero('draws'))
    xc = f"{NR}.child('xclaim').child($uid)"
    X = f"root.child('xfer').child({xc}.child('f').val())"
    carry = AND(f"{xc}.child('k').isString()", f"{X}.child('k').val() === {xc}.child('k').val()",
                f"newData.child('rating').val() === {X}.child('r').val()", f"newData.child('games').val() === {X}.child('g').val()",
                f"newData.child('wins').val() === {X}.child('w').val()", f"newData.child('losses').val() === {X}.child('l').val()",
                f"newData.child('draws').val() === {X}.child('d').val()", f"newData.child('games').val() > {num('data', 'games')}")
    counter = {'.validate': "newData.isNumber() && newData.val() >= 0 && newData.val() <= 1000000"}
    players = {
        '.read': 'auth != null',
        '$uid': {
            '.write': 'auth != null && auth.uid === $uid',
            '.validate': AND("newData.hasChildren(['name', 'rating'])", "newData.child('rating').isNumber()",
                             "newData.child('name').isString()", "newData.child('name').val().length >= 1", "newData.child('name').val().length <= 16",
                             OR(AND('!data.exists()', OR(create, carry)), AND('data.exists()', OR(unchanged, settle, carry)))),
            'games': counter, 'wins': counter, 'losses': counter, 'draws': counter,
            'last': {'.validate': 'newData.isString() && newData.val().length <= 64'},
        },
    }
    if P['hist']:
        players['$uid']['hist'] = {'$i': {'.validate': "$i.matches(/^[0-9]{1,2}$/) && newData.hasChildren(['g', 'r']) && newData.child('g').isString() && newData.child('g').val().length <= 64 && newData.child('r').isNumber() && (!newData.child('o').exists() || (newData.child('o').isString() && newData.child('o').val().length <= 16)) && (!newData.child('why').exists() || (newData.child('why').isString() && newData.child('why').val().length <= 16))"}}
    players['$uid']['$other'] = {'.validate': "newData.isString() ? newData.val().length <= 64 : (newData.isNumber() || newData.isBoolean())"} if not P['hist'] else {'.validate': "newData.isString() ? newData.val().length <= 64 : (newData.isNumber() || newData.isBoolean())"}

    # ------------------------------------------------------------------ open / pc / xfer / xclaim
    Gv = "root.child('games').child(data.val())"
    Ov = outcome(Gv, '$uid')
    GN = f"{NR}.child('games').child(newData.val())"
    link = AND("newData.isString()", f"!root.child('games').child(newData.val()).exists()", f"{GN}.child('rated').val() === true",
               OR(f"{GN}.child('b').val() === $uid", f"{GN}.child('w').val() === $uid"),
               OR('!data.exists()', f"data.val() === {GN}.child('pv').val()") if P['bg'] else '!data.exists()')
    open_ = {
        '.read': 'auth != null',
        '$uid': {
            '.write': OR(AND('auth != null', 'newData.exists()', link),
                         AND('auth != null', 'auth.uid === $uid', '!newData.exists()',
                             OR(AND(f"{NR}.child('players').child($uid).child('last').val() === data.val()",
                                    "root.child('players').child($uid).child('last').val() !== data.val()"),
                                Ov['void']))),
        },
    }
    pc = {
        '$uid': {
            '.read': 'auth != null && auth.uid === $uid',
            '$opp': {
                '.write': 'auth != null && auth.uid === $uid && newData.exists()',
                '.validate': AND("newData.hasChildren(['d', 'n'])", "newData.child('d').isNumber()", "newData.child('n').isNumber()",
                                 f"newData.child('d').val() * {DAY} <= now", f"now < (newData.child('d').val() + 1) * {DAY}",
                                 "(data.exists() && data.child('d').val() === newData.child('d').val() ? newData.child('n').val() === data.child('n').val() + 1 : newData.child('n').val() === 1)"),
            },
        },
    }
    PL = "root.child('players').child($uid)"
    xfer = {
        '$uid': {
            '.write': 'auth != null && auth.uid === $uid',
            '.validate': AND("newData.hasChildren(['k', 'r'])", "newData.child('k').isString()", "newData.child('k').val().length >= 16",
                             "newData.child('k').val().length <= 64",
                             f"newData.child('r').val() === {PL}.child('rating').val()", f"newData.child('g').val() === {PL}.child('games').val()",
                             f"newData.child('w').val() === {PL}.child('wins').val()", f"newData.child('l').val() === {PL}.child('losses').val()",
                             f"newData.child('d').val() === {PL}.child('draws').val()"),
        },
    }
    xclaim = {
        '$uid': {
            '.write': 'auth != null && auth.uid === $uid',
            '.validate': "newData.hasChildren(['f', 'k']) && newData.child('f').isString() && newData.child('f').val().length <= 128 && newData.child('k').isString() && newData.child('k').val().length <= 64",
        },
    }

    # ------------------------------------------------------------------ games
    EL = "(now - data.child('t').val())"
    own = "(data.child('b').val() === auth.uid ? 'mb' : 'mw')"
    oth = "(data.child('b').val() === auth.uid ? 'mw' : 'mb')"
    tcv = f"data.child('{TCK}').val()"
    BYO = tern(tcv, {k: v[1] for k, v in P['tcs'].items()}, 0)
    INC = tern(tcv, {k: v[2] for k, v in P['tcs'].items()}, 0)
    MAINN = tern(f"newData.child('{TCK}').val()", {k: v[0] for k, v in P['tcs'].items()}, 0)
    M = f"data.child({own}).val()"
    NM = f"newData.child({own}).val()"
    USED = f"({EL} > {P['free']} ? {EL} - {P['free']} : 0)" if P['free'] else EL
    REM = f"({M} > {USED} ? {M} - {USED} : 0)"
    clocked = f"data.child('{TCK}').exists() && data.child('mb').isNumber() && data.child('mw').isNumber()"
    charge = AND(f"{EL} <= {M} + {P['free']} + {BYO} + {SLACK}", f"{NM} <= {REM} + {INC} + {SLACK}")
    legacy = f"{EL} <= {P['legacy_byo'] + SLACK}" if P['legacy_byo'] else 'true'
    moved = "newData.child('moves').val() !== data.child('moves').val()"
    RT = P.get('rt')
    hsame = "newData.child('hb').val() === data.child('hb').val() && newData.child('hw').val() === data.child('hw').val()" if RT else None
    tmoved = "newData.child('t').val() !== data.child('t').val()"
    if P['bg']:   # accepting a resignation (token x1..y3) is the one move that does not charge the mover
        clock_on_move = f"(!({moved}) || newData.child('moves').val().matches(/[xy][123]$/) || !({clocked}) || {charge})"
    else:
        clock_on_move = f"(!({moved}) || ({clocked} ? {charge} : {legacy}))"
    # my own clock never grows outside a charged move; the opponent's never changes
    clock_keep = AND(f"newData.child({oth}).val() === data.child({oth}).val()",
                     f"({moved} || !data.child({own}).isNumber() || {NM} <= {M})")
    turn = None
    NT = P.get('nt')
    if NT:   # extra turns: the mover names the next player (b / w) with every move; nt changes only with a move or when the game ends
        turn = AND(f"(!({moved}) || (data.child('nt').exists() ? data.child('nt').val() === auth.uid : (data.child('moves').val() === '' && data.child('{P['first']}').val() === auth.uid)))",
                   f"(!({moved}) || newData.child('status').val() !== 'play' || newData.child('nt').val() === data.child('b').val() || newData.child('nt').val() === data.child('w').val())",
                   f"({moved} || newData.child('status').val() !== 'play' || newData.child('nt').val() === data.child('nt').val())")
    elif P['alt']:
        turn = f"(!({moved}) || (data.child('lm').exists() ? data.child('lm').val() !== auth.uid : (data.child('moves').val() !== '' || data.child('{P['first']}').val() === auth.uid)))"
    loser = "newData.child('loser').val()"
    other = AND(OR(f"{loser} === data.child('b').val()", f"{loser} === data.child('w').val()"), f"{loser} !== auth.uid")
    if NT:
        myturn_over = f"(data.child('nt').exists() ? data.child('nt').val() === {loser} : (data.child('moves').val() === '' && data.child('{P['first']}').val() === {loser}))"
    elif P['first']:
        myturn_over = f"(data.child('lm').exists() ? data.child('lm').val() === auth.uid : (data.child('moves').val() === '' && data.child('{P['first']}').val() === {loser}))"
    else:
        myturn_over = None
    LK = f"({loser} === data.child('b').val() ? 'mb' : 'mw')"
    LBYO = BYO
    tout_time = f"({clocked} ? {EL} >= data.child({LK}).val() + {P['free']} + {LBYO} : {EL} >= {P['legacy_byo'] or 0})"
    timeout_ok = AND(other, myturn_over, tout_time, "newData.child('moves').val() === data.child('moves').val()") if not RT else 'false'
    abandon_ok = AND(other, myturn_over, f"{EL} >= 45000", f"!root.child('presence').child({loser}).exists()",
                     "newData.child('moves').val() === data.child('moves').val()", hsame) if P['abandon'] else 'false'
    draw_ok = AND("data.child('offer').child('by').isString()", "data.child('offer').child('by').val() !== auth.uid",
                  OR("data.child('offer').child('by').val() === data.child('b').val()", "data.child('offer').child('by').val() === data.child('w').val()")) if P['draw'] else 'false'
    nst = "newData.child('status').val()"
    leave_play = (f"({nst} === 'play' ? !newData.child('loser').exists() : {nst} === 'resign' ? newData.child('loser').val() === auth.uid"
                  f" : {nst} === 'timeout' ? {timeout_ok} : {nst} === 'abandon' ? {abandon_ok} : {nst} === 'draw' ? {draw_ok}"
                  f" : {nst} === 'over')")
    draw_flag = f"({nst} === 'timeout' || newData.child('draw').val() === data.child('draw').val())"
    frozen = AND(f"{nst} === data.child('status').val()", "newData.child('loser').val() === data.child('loser').val()",
                 "newData.child('draw').val() === data.child('draw').val()", "newData.child('moves').val() === data.child('moves').val()",
                 "newData.child('t').val() === data.child('t').val()", "newData.child('mb').val() === data.child('mb').val()",
                 "newData.child('mw').val() === data.child('mw').val()",
                 "newData.child('mo').val() === data.child('mo').val()" if P['bg'] else None,
                 "newData.child('nt').val() === data.child('nt').val()" if NT else None,
                 "newData.child('s').val() === data.child('s').val()" if P.get('state') else None, hsame)
    imm_fields = ['b', 'w', 'bn', 'wn', 'br', 'wr', 'rated', 'created', 'room', 'host'] + P['imm']
    immut = AND(*[f"newData.child('{f}').val() === data.child('{f}').val()" for f in imm_fields],
                *([f"newData.child('sc').child('{i}').val() === data.child('sc').child('{i}').val()" for i in (0, 1)] if P['bg'] else []))
    keep = lambda node, u: f"(!data.child('{node}').child(data.child('{u}').val()).exists() || newData.child('{node}').child(data.child('{u}').val()).exists())"
    keeps = AND(keep('res', 'b'), keep('res', 'w'), keep('j', 'b'), keep('j', 'w'))
    tstamp = f"(!({tmoved}) || (newData.child('t').val() === now && newData.child('lm').val() === auth.uid))"
    lm_keep = f"({tmoved} || newData.child('lm').val() === data.child('lm').val())"
    state_keep = f"({moved} || newData.child('s').val() === data.child('s').val())" if P.get('state') else None   # the state changes only with a move
    # rt: each side's whacks only grow, and only by their own side (moves stays '')
    rt_keep = AND("newData.child('moves').val() === ''",
                  "newData.child('hb').val().beginsWith(data.child('hb').val())", "newData.child('hw').val().beginsWith(data.child('hw').val())",
                  "(newData.child('hb').val() === data.child('hb').val() || data.child('b').val() === auth.uid)",
                  "(newData.child('hw').val() === data.child('hw').val() || data.child('w').val() === auth.uid)") if RT else None
    update = AND(immut, keeps, tstamp, lm_keep,
                 f"(data.child('status').val() !== 'play' ? {frozen} : {AND('newData.child(' + q('moves') + ').val().beginsWith(data.child(' + q('moves') + ').val())', leave_play, turn, clock_on_move, clock_keep, draw_flag, state_keep, rt_keep)})")
    # creation
    bn = "newData.child('b').val()"
    wn = "newData.child('w').val()"
    RP = lambda u: f"root.child('players').child({u})"
    rated_new = AND(f"root.child('lobby').child({bn}).exists()", f"root.child('lobby').child({wn}).exists()",
                    f"!root.child('open').child({bn}).exists()", f"!root.child('open').child({wn}).exists()",
                    f"newData.child('br').val() === {RP(bn)}.child('rating').val()", f"newData.child('wr').val() === {RP(wn)}.child('rating').val()",
                    "!newData.child('pv').exists()" if P['bg'] else None)
    if P['bg']:
        PV = "root.child('games').child(newData.child('pv').val())"
        rated_next = AND("newData.child('pv').isString()", f"{PV}.child('nx').val() === $gid", f"{PV}.child('b').val() === {bn}",
                         f"{PV}.child('w').val() === {wn}", f"{PV}.child('rated').val() === true", f"{PV}.child('status').val() === 'over'",
                         f"{PV}.child('mo').val() !== true", f"{PV}.child('br').val() === newData.child('br').val()",
                         f"{PV}.child('wr').val() === newData.child('wr').val()", f"{PV}.child('f').val() === newData.child('f').val()",
                         f"{PV}.child('mid').val() === newData.child('mid').val()",
                         f"{PV}.child('after').child('0').val() === newData.child('sc').child('0').val()",
                         f"{PV}.child('after').child('1').val() === newData.child('sc').child('1').val()",
                         f"root.child('open').child({bn}).val() === newData.child('pv').val()", f"root.child('open').child({wn}).val() === newData.child('pv').val()")
        rated_ok = OR(rated_new, rated_next)
    else:
        rated_ok = rated_new
    NRg = 'newData.parent().parent()'   # new root, seen from games/$gid
    create_g = AND("newData.child('status').val() === 'play'", "newData.child('moves').val() === ''",
                   "newData.child('created').val() === now", "newData.child('t').val() === now", f"{bn} !== {wn}",
                   "newData.child('b').isString()", "newData.child('w').isString()",
                   "!newData.child('loser').exists()", "!newData.child('res').exists()", "!newData.child('lm').exists()",
                   "!newData.child('nt').exists()" if NT else None,
                   "newData.child('hb').val() === '' && newData.child('hw').val() === ''" if RT else None,
                   f"(!newData.child('mb').exists() || newData.child('mb').val() <= {MAINN})", f"(!newData.child('mw').exists() || newData.child('mw').val() <= {MAINN})",
                   f"(newData.child('rated').val() !== true || ({rated_ok} && {NRg}.child('open').child({bn}).val() === $gid && {NRg}.child('open').child({wn}).val() === $gid))")
    vfield = P.get('variant')
    shape = AND("newData.hasChildren(['b', 'w', 'moves', 'status'])", "newData.child('moves').isString()",
                f"newData.child('moves').val().length <= {P['moves_max']}", "newData.child('status').isString()",
                ((f"(!newData.child('{vfield[0]}').exists() || (" if len(vfield) > 2 and vfield[2] else "") +   # (optional: older clients write none)
                 f"newData.child('{vfield[0]}').isString() && newData.child('{vfield[0]}').val().matches(/^({'|'.join(vfield[1])})$/)" +
                 ("))" if len(vfield) > 2 and vfield[2] else "")) if vfield else None,
                "(!newData.child('sd').exists() || (newData.child('sd').isString() && newData.child('sd').val().length <= 32))" if name == 'shogi' else None,
                "newData.child('n').isNumber() && newData.child('n').val() >= 2 && newData.child('n').val() <= 6" if name == 'dots' else None,
                "(!newData.child('s').exists() || (newData.child('s').isString() && newData.child('s').val().length <= 6000))" if P.get('state') else None,
                "newData.child('k').isNumber() && newData.child('k').val() >= 1 && newData.child('k').val() <= 1.5" if P.get('state') else None,
                f"newData.child('hb').isString() && newData.child('hw').isString() && newData.child('hb').val().length <= {P['moves_max']} && newData.child('hw').val().length <= {P['moves_max']}" if RT else None)
    part = "(data.child('b').val() === auth.uid || data.child('w').val() === auth.uid)"
    games = {
        '$gid': {
            '.read': 'auth != null',
            '.write': OR(AND('auth != null', '!data.exists()', OR(f"{bn} === auth.uid", f"{wn} === auth.uid")),
                         AND('auth != null', part, 'newData.exists()'),
                         AND('auth != null', part, '!newData.exists()', "data.child('status').val() === 'play'", "data.child('moves').val() === ''",
                             "(!data.child('hb').exists() || (data.child('hb').val() === '' && data.child('hw').val() === ''))" if P.get('rt') else None,
                             OR("data.child('rated').val() !== true", AND("!data.child('j').exists()", "!data.child('pv').exists()")))),
            '.validate': AND(shape, f"(!data.exists() ? {create_g} : {update})"),
            'res': {
                '$u': {
                    '.validate': OR(AND('data.exists()', "newData.child('s').val() === data.child('s').val()", "newData.child('t').val() === data.child('t').val()"),
                                    AND('!data.exists()', '$u === auth.uid', "newData.hasChildren(['s', 't'])",
                                        "(newData.child('s').val() === 0 || newData.child('s').val() === 0.5 || newData.child('s').val() === 1)",
                                        "newData.child('t').val() === now",
                                        "(!data.parent().child(newData.parent().parent().child('b').val() === $u ? newData.parent().parent().child('w').val() : newData.parent().parent().child('b').val()).exists() || now - data.parent().child(newData.parent().parent().child('b').val() === $u ? newData.parent().parent().child('w').val() : newData.parent().parent().child('b').val()).child('t').val() <= " + str(FB) + ")")),
                },
            },
            'j': {'$u': {'.validate': "newData.val() === true && (data.exists() || $u === auth.uid)"}},
            'lm': {'.validate': 'newData.isString()'},
            't': {'.validate': 'newData.isNumber()'},
            'mb': {'.validate': 'newData.isNumber() && newData.val() >= 0'},
            'mw': {'.validate': 'newData.isNumber() && newData.val() >= 0'},
            'bn': {'.validate': 'newData.isString() && newData.val().length <= 16'},
            'wn': {'.validate': 'newData.isString() && newData.val().length <= 16'},
            'br': {'.validate': 'newData.isNumber()'},
            'wr': {'.validate': 'newData.isNumber()'},
        },
    }
    if P['draw']:
        games['$gid']['offer'] = {'.validate': "newData.child('by').val() === auth.uid || (data.exists() && newData.child('by').val() === data.child('by').val())"}

    # ------------------------------------------------------------------ lobby / rooms / chat / watch / presence / profiles / sync
    small = {'.validate': "newData.isString() ? newData.val().length <= 64 : (newData.isNumber() || newData.isBoolean())"}
    # stale records (owner gone without its disconnect handler): rooms / lobby entries carry hb = server time of the owner's last
    # heartbeat (every 60 s; the owner can only set it to now or keep it); anyone may delete a record whose heartbeat is older than
    # LIVE_STALE (records of older clients without hb: created / since older than LEGACY_STALE), a room nobody joined that expired
    # over ROOM_EXPIRED ago, and a presence entry whose t is older than PRES_GONE (presence beats every 60 s). Mirrored in <game>/online.js.
    hb = {'.validate': 'newData.isNumber() && (newData.val() === now || newData.val() === data.val())'}
    stale_rec = lambda base: (f"(data.child('hb').isNumber() ? now - data.child('hb').val() > {LIVE_STALE}"
                              f" : (!data.child('{base}').isNumber() || now - data.child('{base}').val() > {LEGACY_STALE}))")
    lobby = {
        '.read': 'auth != null',
        '$uid': {
            '.write': OR("auth != null && (auth.uid === $uid || (data.exists() && newData.exists() && !data.child('game').exists() && newData.child('name').val() === data.child('name').val() && newData.child('rating').val() === data.child('rating').val() && newData.child('since').val() === data.child('since').val()))",
                         AND('auth != null', 'data.exists()', '!newData.exists()', stale_rec('since'))),
            '.validate': "newData.hasChildren(['name', 'rating']) && newData.child('name').isString() && newData.child('name').val().length <= 16 && newData.child('rating').isNumber() && (auth.uid !== $uid || newData.child('rating').val() === root.child('players').child($uid).child('rating').val())",
            'game': {'.validate': 'newData.isString() && newData.val().length <= 64'},
            'hb': hb,
            '$other': small,
        },
    }
    rooms = {
        '.read': 'auth != null',
        '$code': {
            '.write': OR("auth != null && (!data.exists() || data.child('host').val() === auth.uid || (!data.child('game').exists() && newData.child('host').val() === data.child('host').val()))",
                         AND('auth != null', 'data.exists()', '!newData.exists()',
                             OR(stale_rec('created'), f"(!data.child('game').exists() && data.child('expires').isNumber() && now - data.child('expires').val() > {ROOM_EXPIRED})"))),
            '.validate': "$code.matches(/^[A-Z0-9]{4,8}$/) && newData.hasChildren(['host']) && newData.child('host').isString() && (!newData.child('name').exists() || (newData.child('name').isString() && newData.child('name').val().length <= 16)) && (!newData.child('title').exists() || (newData.child('title').isString() && newData.child('title').val().length <= 24))",
            'hb': hb,
            '$other': small,
        },
    }
    chat = {
        '.read': 'auth != null',
        'seq': {'.write': 'auth != null', '.validate': 'newData.isNumber() && ((!data.exists() && newData.val() === 1) || newData.val() === data.val() + 1)'},
        'msgs': {
            '$slot': {
                '.write': 'auth != null && newData.exists()',
                '.validate': "$slot.matches(/^(1[0-9]|[0-9])$/) && newData.hasChildren(['n', 'uid', 'name', 'text', 't']) && newData.child('uid').val() === auth.uid && newData.parent().parent().parent().child('chatLast').child(auth.uid).val() === now",
                'n': {'.validate': "newData.isNumber() && newData.val() >= 1 && newData.val() <= root.child('chat').child('seq').val()"},
                'uid': {'.validate': 'newData.isString()'},
                'name': {'.validate': 'newData.isString() && newData.val().length >= 1 && newData.val().length <= 16'},
                'text': {'.validate': 'newData.isString() && newData.val().length >= 1 && newData.val().length <= 100'},
                't': {'.validate': 'newData.isNumber() && newData.val() === now'},
                '$other': {'.validate': False},
            },
        },
    }
    chat_last = {'$uid': {'.write': 'auth != null && auth.uid === $uid && newData.exists()',
                          '.validate': 'newData.isNumber() && newData.val() === now && (!data.exists() || now - data.val() >= 3000)'}}
    watch = {'.read': 'auth != null', '$gid': {'$uid': {'.write': 'auth != null && auth.uid === $uid', '.validate': 'newData.isBoolean() && newData.val() === true'}}}
    presence = {
        '.read': 'auth != null',
        '$uid': {
            '.write': OR('auth != null && auth.uid === $uid',
                         AND('auth != null', 'data.exists()', '!newData.exists()',
                             f"(!data.child('t').isNumber() || now - data.child('t').val() > {PRES_GONE})")),
            '.validate': "newData.hasChildren(['name']) && newData.child('name').isString() && newData.child('name').val().length <= 16",
            '$other': small,
        },
    }
    profiles = {
        '.read': 'auth != null',
        '$uid': {
            '.write': 'auth != null && auth.uid === $uid',
            '.validate': "newData.hasChildren(['n']) && newData.child('n').isString() && newData.child('n').val().length >= 1 && newData.child('n').val().length <= 16",
            '$other': small,
        },
    }
    sync = {
        '$uid': {
            '.read': 'auth != null && auth.uid === $uid',
            '.write': 'auth != null && auth.uid === $uid',
            '.validate': "newData.hasChildren(['d', 't']) && newData.child('d').isString() && newData.child('d').val().length <= 400000 && newData.child('t').isNumber()",
        },
    }
    if P['bg'] or P.get('dkey'):
        sync['$uid']['k'] = {'.validate': 'newData.isString() && newData.val().length <= 64'}
    probes = {'secf': {'.read': 'auth != null'}} if P.get('fisprobe') else {}
    if P.get('xs'):   # the dominoes' messages (see GAMES['domino'])
        GX = "root.child('games').child($gid)"
        partx = f"({GX}.child('b').val() === auth.uid || {GX}.child('w').val() === auth.uid)"
        probes['xs'] = {
            '$gid': {
                '.read': f"auth != null && {partx}",
                # the whole list may go once the game is over (the players tidy up)
                '.write': f"auth != null && data.exists() && !newData.exists() && {partx} && (!{GX}.exists() || {GX}.child('status').val() !== 'play')",
                '$i': {
                    '.write': f"auth != null && !data.exists() && newData.exists() && {partx} && {GX}.child('status').val() === 'play'",
                    '.validate': f"$i.matches(/^[0-9]{{1,4}}$/) && newData.hasChildren(['u', 'd']) && newData.child('u').val() === auth.uid && newData.child('d').isString() && newData.child('d').val().length <= {XS_MAX}",
                    'u': {'.validate': 'newData.isString()'},
                    'd': {'.validate': 'newData.isString()'},
                    '$other': {'.validate': False},
                },
            },
        }   # probe: the Fischer time control 'fis' is accepted
    return {'rules': {
        'secv': {'.read': 'auth != null'},          # probe: readable only under these rules (the client switches to the secure protocol)
        **probes,
        'players': players, 'open': open_, 'pc': pc, 'xfer': xfer, 'xclaim': xclaim,
        'lobby': lobby, 'rooms': rooms, 'games': games, 'chat': chat, 'chatLast': chat_last, 'watch': watch,
        'presence': presence, 'profiles': profiles, 'sync': sync,
    }}


def nested(name, P, node):
    # the rules of a game kept under root/<node> of another game's database: every root.child(x) becomes root.child(node).child(x)
    txt = json.dumps(build(name, P)['rules'])
    txt = txt.replace("root.child('", "root.child('" + node + "').child('")
    return json.loads(txt)


def main():
    for gn, GP in GAMES.items():   # a host is never hosted itself, and the nodes of one database are distinct
        if 'host' in GP:
            h = GP['host'][0]
            assert (h in GAMES and 'host' not in GAMES[h] and h not in HOSTS) or (h in HOSTS and h not in GAMES), gn
    nodes = [GP['host'] for GP in GAMES.values() if 'host' in GP]
    assert len(nodes) == len(set(nodes))
    check = '--check' in sys.argv
    only = [a for a in sys.argv[1:] if not a.startswith('--')]
    for name, P in list(GAMES.items()) + [(h, None) for h in HOSTS]:
        if P is not None and 'host' in P:
            continue
        if only and name not in only:
            continue
        # a host-only database (HOSTS): no game at the root, only the nodes below
        path = os.path.join(ROOT, MOVED.get(name, name), 'database.rules.json') if P is not None else os.path.join(ROOT, HOSTS[name])
        R = build(name, P) if P is not None else {'rules': {}}
        for gn, GP in GAMES.items():   # games that share this database under their own node
            if GP.get('host', (None,))[0] == name:
                R['rules'][GP['host'][1]] = nested(gn, GP, GP['host'][1])
        txt = json.dumps(R, indent=2, ensure_ascii=False) + '\n'
        shared = [gn for gn, GP in GAMES.items() if GP.get('host', (None,))[0] == name]
        mx, share = MAX_OF.get(name, (MAX_SHARED, 0.9))
        assert len(shared) + (1 if P is not None else 0) <= mx and len(txt.encode('utf-8')) < RULES_MAX * share, (name, shared, len(txt))
        cur = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
        if check:
            print(('same  ' if cur == txt else 'DIFF  ') + path)
        else:
            open(path, 'w', encoding='utf-8').write(txt)
            print('wrote', path, len(txt), 'bytes')


if __name__ == '__main__':
    main()
