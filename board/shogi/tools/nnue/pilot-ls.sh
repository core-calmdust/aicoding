#!/bin/bash
# The light parts of the article of doc 1.02 (sh11235.com, 2026-12: the strongest published shogi NNUE work), at width 1024 on
# the same 1.04 billion positions as pilot-form.sh (micro's evaluation as the teacher, lambda 1.0, oscale 1.0), one pass each,
# form pair:
#   i   the 8 buckets by pieces in hand, the split head 8 + 1 -> 64        (pilot-form.sh's i, +72 against the 512 net on 12-15)
#   k   the 16 buckets by both kings' ranks (--bucket kings), the same head
#   d   the dense head 16 -> 64 (--head dense), the 8 buckets by pieces in hand
#   kd  both
#   tc  (doc 1.03) i + the threat input, compact (pair x attacked square, 26,244 rows: a size the site can download), 512 columns
#   tf  i + the threat input, full (the article's: pair x attacker's square x attacked square, 216,720 rows), 512 columns
# then each plays the 512 net at 20000 nodes, 1000 games (match-kp.sh; i again, so that all four play on the same day).
# The threat nets are slower (about half the speed of i on the work machine): they also play at the nodes that take them as long
# as i takes for 20000 (KPNODES, from kptool bench on this machine), and that is the number that decides.
# The answer: the last "valid" of each and the games. A small difference here is NOT a reason to stop (こあ, 12-18: the article is
# the proof that these work at scale); the threat features come next either way.
#   bash board/shogi/tools/nnue/pilot-ls.sh
# RUNS="k kd" for some of them only (default: all six); PLAY=0 without the games. About 1.5 hours a run on the Mac (the threat
# runs longer: see the log's k/s) + about an hour of games each.
# Stop: Ctrl+C (or in another tab: pkill -f pilot-ls.sh; pkill -f gtrain.py; pkill -f usimatch); the same command goes on
# (a run continues from its .ckpt, a finished one is not trained again).
# D (default "/Volumes/Orico A 8TB/shogi_data") = the data disk; MICRO / VAL = the files (default micro1b.bin / micro_val.bin).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); D=${D:-/Volumes/Orico A 8TB/shogi_data}; MICRO=${MICRO:-$D/micro1b.bin}; VAL=${VAL:-$D/micro_val.bin}
[ -f "$MICRO" ] || { echo "no data: $MICRO"; exit 1; }
[ -f "$VAL" ] || { echo "no validation file: $VAL"; exit 1; }
cd "$HERE"
for NAME in ${RUNS:-i k d kd tc tf}; do
  case $NAME in
    i)  F="--ob 8 --l1 8 --l2 64";;
    k)  F="--ob 16 --bucket kings --l1 8 --l2 64";;
    d)  F="--ob 8 --head dense --l1 16 --l2 64";;
    kd) F="--ob 16 --bucket kings --head dense --l1 16 --l2 64";;
    tc) F="--ob 8 --l1 8 --l2 64 --threat compact --threat-width 512";;
    tf) F="--ob 8 --l1 8 --l2 64 --threat full --threat-width 512";;
    *) echo "unknown run: $NAME"; exit 1;;
  esac
  OUT="$D/pilot_$NAME.bin"
  if ! { [ -f "$D/pilot_$NAME.log" ] && grep -q "^done: " "$D/pilot_$NAME.log"; }; then
    python3 gtrain.py "$MICRO" "$OUT" --form pair --hidden 1024 $F --passes 1 --lambda 1.0 --oscale 1.0 --val "$VAL" $EXTRA >> "$D/pilot_$NAME.log" 2>&1 || { tail -5 "$D/pilot_$NAME.log"; exit 1; }
  fi
  echo "== $NAME ($F)"; grep "M  loss" "$D/pilot_$NAME.log" | tail -1
  [ "$PLAY" = 0 ] && continue
  bash "$HERE/match-kp.sh" "$OUT" 20000 100 10
  case $NAME in t*)
    # the same time as i: nodes x (this net's nodes a second / i's), both measured here (kptool bench, 8 positions)
    W=${WORK:-$HOME/shogi-kp-work}; KI=$(bash "$HERE/build-kp.sh" "$W" "$D/pilot_i.bin" | tail -1); KT=$(bash "$HERE/build-kp.sh" "$W" "$OUT" | tail -1)
    SI=$(cd "$HERE/../match" && "$KI" bench "$D/pilot_i.bin" 200000 8 | awk '/knps/ { print $(NF - 3) }'); ST=$(cd "$HERE/../match" && "$KT" bench "$OUT" 200000 8 | awk '/knps/ { print $(NF - 3) }')
    KN=$(( 20000 * ST / SI )); echo "== $NAME at i's speed: $ST knps against i's $SI -> $KN nodes where i has 20000"
    KPNODES=$KN bash "$HERE/match-kp.sh" "$OUT" 20000 100 10;;
  esac
done
