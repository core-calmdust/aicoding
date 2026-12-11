# 探索の数値の自動調整（SPSA）

`engine.c` の `TUNE_LIST` にある探索の数値（枝刈りの幅、LMR の表、履歴の大きさなど 21個。2026-12-09 から、4手前の継続履歴とポーンの並びの履歴の重み `CH4W`・`PHW` も含む）を、エンジン同士の短い対局をたくさん回して自動で合わせる道具。Fishtest と同じ SPSA の式。公開版の `engine.wasm`・`engine_mt.wasm` は数値を定数として持つので、この道具を入れても探索は変わらない（-DTUNE のビルドだけが外から変えられる）。

## Mac で回す（一晩〜）
```sh
cd ~/Documents/GitHub/aicoding/board/chess && git pull
caffeinate -i python3 tools/spsa/spsa.py run --pairs 30000 --ms 80 2>&1 | tee nnwork/spsa.log
```
- 1手80ミリ秒（ネイティブ）。1組2局を、CPU のコア数−1 の並列で回す（`--workers` で変えられる）。M4 Pro で 1時間に約2,500組、3万組で約12時間の見込み。
- 途中で止めても（Ctrl-C）、同じコマンドで続きから。状態は `nnwork/spsa-state.json`。

## 終わったら確かめる
```sh
caffeinate -i python3 tools/spsa/spsa.py verify --games 2000 --ms 80 2>&1 | tail -1
python3 tools/spsa/spsa.py show
```
送るもの：`verify` の最後の1行と `show` の全部。プラスがはっきりしていれば（95% の幅の下側が 0 より上）、`TUNE_LIST` の既定の値を書き換えて wasm を作り直し、長めの時間でも確かめてから公開する。
