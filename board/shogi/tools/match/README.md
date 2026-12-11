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
