# 将棋AIの強さ測定（技巧と対局）

サイトの将棋AI（`engine.c` ＋ `nnue.bin.gz`）を、強さの目安が公表されている将棋ソフト「技巧2」（GPL-3.0）と Mac で対局させます。
技巧はこの測定の物差しとして手元で使うだけで、サイトには何も含めません。

技巧2の README による目安：読みの深さ（DepthLimit）1〜5 ＝ 将棋倶楽部24の 8級（R800）・5級（R1100）・2級（R1400）・初段（R1600）・二段（R1800）。深さ6以上は公表されていないので、深さ5との差から換算します。

## 使い方

```bash
cd ~/Documents/GitHub/aicoding
bash board/shogi/tools/match/run-gikou.sh
```

1. サイトのエンジンをネイティブでビルド（`usimatch`）
2. 技巧をダウンロードしてビルド（Apple シリコンでは Intel 版として作り Rosetta で動かします。Rosetta が無いと言われたら `softwareupdate --install-rosetta --agree-to-license`）
3. 技巧の評価ファイル（リリースの zip）を取得
4. 対局：既定は最強設定（1手150万局面）で、技巧の深さ5・6・7と各40局（3つ同時に実行。序盤は `openings.txt` の100通りから、先後を入れ替えて2局ずつ）

終わると深さごとの成績が表示されます。その数行を Claude に渡してください。

## 設定（任意）

```bash
NODES=370000 DEPTHS="5 6" GAMES=60 bash board/shogi/tools/match/run-gikou.sh
```

| 変数 | 既定 | 内容 |
|---|---|---|
| `NODES` | 1500000 | サイトのAIが1手に読む局面数（最強 1,500,000、その下の段階 250,000・100,000・50,000 …、shogi/index.html の LEVELS） |
| `DEPTHS` | `5 6 7` | 技巧の読みの深さ |
| `GAMES` | 40 | 深さごとの対局数 |
| `NET` | `board/shogi/nnue.bin.gz` | 評価関数ファイル（512幅も可） |

## 木の突き合わせ（treecmp.sh、2026-12-11）

`bash board/shogi/tools/match/treecmp.sh <局面の番号> <深さ> [表示行数]`：同じ局面・同じ深さ・同じ評価関数で、こちらの探索と やねうら王の探索の節点を1行ずつ書き出し、最初に食い違う所から並べて表示する（`claude/shogi-search-comparison.md` 0.93・0.94）。既定は 探索 v9（`spsa.py` の Y2）。探索 v10（やねうら王の探索の再実装、計測専用。リポジトリには置かない）のファイルを手元で入れてあるときは v10 が既定になり、序盤100局面（深さ10）と中終盤34局面（`POS=treecmp-mid.txt`、深さ9）は全行が一致する。`POS=` で局面のファイル（既定 openings.txt）、`PARAMS=` で こちらの設定（v9 は `spsa.py` の Y2 など）。


## 開始局面（2026-12-11）

`openings.txt`（100行）は先後入れ替えで200局までしか別の対局にならない（局面数を固定するとエンジンは同じ手を指す）。`yo-ours.sh` の既定は `openings-1000.txt`（`python3 board/shogi/tools/match/gen-openings.py 1000 1` でサイトの定跡から作る、2000局まで別の対局）。`OPENINGS=<ファイル>` で差し替え。

## 結果の数え方と打ち切り（2026-12-17）

- `pairstat.py`：同じ開始局面の先後2局を1組として数える（0・½・1・1½・2 点の5通り）。`yo-ours.sh`・`yo-gikou.sh`（micro との対局）・`tools/nnue/match-kp.sh` は、これまでの結果の行の下に組ごとの内訳と nElo（組のばらつきで割った差。±は95%の幅）を出す。`SPRT=0,10` を付けると逐次検定（nElo 0 か 10 か、誤り各5%）の対数尤度比と判定も出す。単独では `python3 tools/match/pairstat.py [--flip] [--sprt 0,10] ログ…`。
- `ADJ=400,6`（usimatch `--adjudicate 400,6`）：両方のエンジンが同じ側を 400 点以上の優勢と見る手がそれぞれ6手続いたら、その側の勝ちで終える。既定は切。読む量が少ないと評価が当てにならず結果が変わるので、2万局面以上で使う（作業機：2万局面・64局で 49局が打ち切り、結果が変わったのは1局）。
- `KPNODES=<n>`（`match-kp.sh`）：試すネットの側だけ1手の局面数を変える。遅いネットを「同じ時間ならこれだけ読める」局面数で比べる用（n = 局面数 × そのネットの毎秒局面数 ÷ 相手の毎秒局面数。`kptool bench` で同じ機械で測る）。

`python3 board/shogi/tools/match/spsa.py tune --micro "<つようら王11micro のフォルダ>" --table v9e --base v9e --nodes 40000 --yo-nodes 20000 --procs 10`：探索の数値をまとめて調整する（相手は やねうら王＋micro。先に `yo-gikou.sh` を `OPP=micro` で1度回してあること）。既定のネットはサイトの nnue-p2048（`NET=` で別のネット）。途中経過は `now:` の行、止めるのは Ctrl+C（続きは同じコマンド）。`test --micro … --set "…"` で確認の対局。
