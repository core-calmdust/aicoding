#!/bin/bash
# The small test (width 1024, 1.04 billion positions, one pass: doc 0.58's a = -24, d = +67) with the scores of a strong
# deep-learning engine as the teacher: penguinkumimanu/Knowledge_distilled_dataset_by_DLSuisho15b (Hugging Face; the positions
# of nodchip's tanuki-.nnue-pytorch-2024-07-30.1 = the ones of our train.bin, each replaced by the end of its quiescence
# search, shuffled, the score = 600 x logit of DL Suisho 15b's value; 20 GB = 500 million positions a file).
#   bash shogi/tools/nnue/pilot-dl.sh fetch     download shuffled_01.bin, shuffled_02.bin and the first 4 GB of shuffled_03.bin (44 GB;
#                                               run again to continue) and print what the scores look like (psvstat.py)
#   bash shogi/tools/nnue/pilot-dl.sh run       train pilot_f.bin (lambda 1.0 = the scores alone, like d) and play it: 20000 nodes, 1000 games
# D (default "/Volumes/Orico A 8TB/shogi_data") = the data disk; the files go to $D/dlsuisho/.
# OSCALE: gtrain.py's --oscale. Default: so that the net's output stays as large as d's (micro's scores, --oscale 1.0):
# the size of $D/micro1b.bin's scores / the size of these (psvstat.py --oscale-ref); 1.0 without that file.
# NAME (default f): the net is $D/pilot_$NAME.bin. EXTRA: more options for gtrain.py (another run: NAME=g EXTRA="--lambda 0.75").
set -e
HERE=$(cd "$(dirname "$0")" && pwd); D=${D:-/Volumes/Orico A 8TB/shogi_data}; S="$D/dlsuisho"; NAME=${NAME:-f}
REPO=penguinkumimanu/Knowledge_distilled_dataset_by_DLSuisho15b; PART=4000000000
[ -d "$D" ] || { echo "no such folder: $D (set D=...)"; exit 1; }
mkdir -p "$S"
size() { [ -f "$1" ] && wc -c < "$1" | tr -d ' ' || echo 0; }
# one file, whole ($3 empty) or its first $3 bytes; a broken connection continues from where it stopped, up to 30 times
get() {
  local out="$S/$1" url="https://huggingface.co/datasets/$REPO/resolve/main/$1" want=$2 t=0 have
  while :; do
    have=$(size "$out")
    if [ -n "$want" ] && [ "$have" -ge "$want" ]; then
      # (a server that ignores the range sends the whole file: keep the first $want bytes)
      [ "$have" -gt "$want" ] && python3 -c "import os,sys; os.truncate(sys.argv[1], int(sys.argv[2]))" "$out" "$want"
      echo "$1: done ($want bytes)"; return 0
    fi
    if [ -n "$want" ]; then curl -fL --http1.1 --retry 5 -r "$have-$((want - 1))" "$url" >> "$out" && continue
    else curl -fL -C - --http1.1 --retry 5 -o "$out" "$url" && { echo "$1: done ($(size "$out") bytes)"; return 0; }; fi
    rc=$?; t=$((t + 1))
    [ $t -ge 30 ] && { echo "download failed: $1 (run the same command again to continue)"; return 1; }
    echo "  connection broken (curl $rc), continuing ($t/30)"; sleep 3
  done
}
FILES=("$S/shuffled_01.bin" "$S/shuffled_02.bin" "$S/shuffled_03.bin")
case "$1" in
fetch)
  get shuffled_01.bin ""; get shuffled_02.bin ""; get shuffled_03.bin $PART
  python3 "$HERE/psvstat.py" "${FILES[@]}" $([ -f "$D/micro1b.bin" ] && echo --oscale-ref "$D/micro1b.bin")
  [ -f "$D/train.bin" ] && python3 "$HERE/psvstat.py" "$D/train.bin"
  ;;
run)
  for f in "${FILES[@]}"; do [ -f "$f" ] || { echo "missing $f: run 'pilot-dl.sh fetch' first"; exit 1; }; done
  if [ -z "$OSCALE" ]; then
    if [ -f "$D/micro1b.bin" ]; then OSCALE=$(python3 "$HERE/psvstat.py" "${FILES[0]}" --oscale-ref "$D/micro1b.bin" | awk '/^oscale/ { print $2 }'); else OSCALE=1.0; echo "no $D/micro1b.bin: --oscale 1.0"; fi
  fi
  echo "pilot_$NAME: --oscale $OSCALE $EXTRA"
  cd "$HERE"
  python3 gtrain.py "${FILES[@]}" "$D/pilot_$NAME.bin" --hidden 1024 --ob 8 --l1 8 --l2 64 --passes 1 --max 1040000000 --lambda 1.0 --oscale "$OSCALE" $EXTRA > "$D/pilot_$NAME.log" 2>&1 || { tail -5 "$D/pilot_$NAME.log"; exit 1; }
  tail -2 "$D/pilot_$NAME.log"
  echo "== $NAME"
  bash "$HERE/match-kp.sh" "$D/pilot_$NAME.bin" 20000 100 10
  ;;
*) echo "usage: pilot-dl.sh fetch | run"; exit 1 ;;
esac
