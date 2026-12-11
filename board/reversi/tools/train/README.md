# リバーシ評価関数の学習（tools/train）

`weights.bin.gz`（パターン評価）を学習し直すための一式です。今の重みは **v4**（30フェーズ、2手ごと）。
**v5** はこのフォルダの道具で Mac で学習し、今の v4 と対戦させて強ければ入れ替えます（MODEL_CARD.md「評価関数 v5」）。

## v5 で変えるところ
| | v4（今） | v5 |
|---|---|---|
| フェーズ | 30（2手ごと） | **60（1手ごと）**：手番の偶奇（空きマスの偶奇）を別々に学習できる |
| パターン | セット B（15種・62個） | **セット C** = B ＋「cross」（a1〜d4 の対角とその両隣の10マス、4個） |
| 追加特徴 | 着手可能数・潜在的着手可能数（4種） | ＋**自分の石数**（5種） |
| Multi-ProbCut | v4 用の値（engine.js 固定） | **新しい評価関数で測り直した値を重みのファイルに入れる** |
| ファイル | Int16 の並びだけ | 先頭に16語のヘッダー（形式・フェーズ数・パターン・MPC）、フェーズ間の差分＋バイトの分割で gzip が縮む |
| 大きさ | 8.6MB | 学習後に決まる（見込み 10〜13MB） |

- 読みの速さはほぼ同じ（この作業機の1スレッドで v4 と ±5% 以内）。
- 古い v4 のファイルはそのまま読めます（ヘッダーの有無で判別）。エンジン（engine.js / engine.wasm / engine_mt.wasm）は先に v5 対応済み。**入れ替えは weights.bin.gz の差し替えと ?v= の更新だけ**です（下の「入れ替え」）。
- 自前の深い読みで教師値を付け直す道具（`rvlabel label`）も用意しましたが、Egaroucid のデータ（約3億局面）に対して一晩で付け直せる量（100〜200万局面）では効き目が小さいので、**最初の学習には使いません**（下の「おまけ」）。

## Mac での手順（順番どおり）
作業フォルダ：`board/reversi/tools/train`。`~/data` は Egaroucid のデータを置いた場所（v4 のときと同じ）に読み替えてください。

### 1. ビルド（数秒）
```sh
cd board/reversi/tools/train
cc -O3 -pthread -o rvtrain rvtrain.c -lz -lm
cc -O3 -o rvlabel rvlabel.c -lz -lm
```

### 2. 局面を取り出す（v4 のときの `pairs.bin` / `games.bin` が残っていれば不要。30〜60分）
[Egaroucid の学習データのページ](https://www.egaroucid.nyanyan.dev/ja/technology/train-data/) から（利用規約により再配布不可。各自ダウンロード）
`Egaroucid_Train_Data.zip`（局面と評価値のペア 約2,550万）、`Egaroucid_Train_Data_v0002_0.zip`・`_1.zip`（対局棋譜 約5,200万局）。
```sh
./rvtrain extract pairs.bin --pairs ~/data/Egaroucid_Train_Data
./rvtrain extract games.bin --games --skip auto --frac 0.2 ~/data/Egaroucid_Train_Data_v0002_0 ~/data/Egaroucid_Train_Data_v0002_1
```
（`--skip auto` はフォルダ名の最後の数字＝ランダムだった手数を学習から外します。全部で約3億局面・5GB 前後）

### 3. 学習（2〜4時間）
```sh
./rvtrain train pairs.bin games.bin --out weights_v5.bin.gz --init ../../weights.bin.gz --threads 10 2>&1 | tee train_v5.log
```
- 既定：セット C・60フェーズ・追加特徴5種・300回・**同じ偶奇の前後の手（±2手）**を重み0.3で含める（`--wstep 2`。2026-11-12 より。それまでは±1手＝手番の偶奇が逆の局面を混ぜていた）・重みは 1/16 石単位で保存（`--quant 2`）。
- `--tie 1`：自分自身の鏡像になるパターン（辺・列・対角・隅など）で、鏡像の並びを同じ重みにする（そのテーブルのパラメータが半分になり、少ないデータでも当たりやすい。ファイルの形式とエンジンはそのまま）。
- v4 の重みから始めます（同じ手数の v4 のフェーズ、増えた cross と石数は0から）。
- 1フェーズごとに `validation rmse of the initial weights`（v4 の誤差）と `done: val rmse`（学習後）が出ます。経過と残り時間（ETA）も出ます。
- メモリ：全局面で約7GB＋フェーズごとに最大約5GB。足りなければ `--max-pos 20000000`（1フェーズの局面数の上限）。

### 4. Multi-ProbCut を測り直す（10〜20分）
```sh
./rvlabel mpc games.bin --weights weights_v5.bin.gz --n 1500 --depth 12 --write weights_v5m.bin.gz | tee mpc_v5.log
```
新しい重みで「深い読みと浅い読みの差」を測り、MPC の幅（sigma = A + B·深さ + C·空きマス）を重みのファイルのヘッダーに入れた `weights_v5m.bin.gz` を作ります。比較のため、v4 でも同じように測ってください（v4 の重みは変えずに、測った値を入れた別ファイルを作るだけ）：
```sh
./rvlabel mpc games.bin --weights ../../weights.bin.gz --n 1500 --depth 12 --write weights_v4m.bin.gz | tee mpc_v4.log
```

### 5. 速さを比べる（1分）
```sh
cd ../..          # board/reversi/
node tools/train/nps.js weights.bin.gz tools/train/weights_v5m.bin.gz --depth 13 --rounds 3
```

### 6. 対戦で比べる（約1〜2時間）
v4（A）と v5（B）を同じ設定で対戦させます（定石の終わりから、先後入れ替え）。
```sh
node tools/levelmatch.js --plan D10:D10,L20:L20,T2:T2 --games 100 --wb tools/train/weights_v5m.bin.gz --out tools/levelmatch-out/results-v5.jsonl
node tools/levelmatch.js report --out tools/levelmatch-out/results-v5.jsonl
```
- D10：深さ10固定（評価関数そのものの差）、L20：Lv.20 の設定、T2：1手2秒（速さの差も含む）。
- 止めても同じコマンドで続きから。v4m（MPC を測り直しただけの v4）も見たいときは `--wa tools/train/weights_v4m.bin.gz` を付けた別の `--out` で。

### 7. 送ってほしいもの
1. `train_v5.log` の `done:` の行（`grep done train_v5.log`）と最後の `wrote` の行
2. `mpc_v5.log` と `mpc_v4.log`（全部）
3. 手順5の出力
4. 手順6の `report` の出力（「ここからコピー」〜「ここまで」）
5. `ls -l tools/train/weights_v5m.bin.gz`（大きさ）
6. 勝っていれば `weights_v5m.bin.gz` そのもの（GitHub Desktop で `reversi/weights_v5.bin.gz` として追加しても可）

## 入れ替え（2026-11-23 に実施：`w_b60e4_13m.bin.gz` → `board/reversi/weights.bin.gz`、`?v=5`。次に入れ替えるときは `?v=6`。`weights.pk.bin.gz` は廃止）
1. `weights_v5m.bin.gz` → `board/reversi/weights.bin.gz`（gzip 済みなので再圧縮不要）、`weights.json` を `{"nphase":60,"version":5,…}` に。
2. `weights.bin.gz?v=4` → `?v=5`：`board/reversi/index.html`・`board/reversi/pro/pro.js`・`board/reversi/bench.html`・`atlas/games/reversi.js`（atlas は `atlas/lazy.js` の `games/reversi.js?v=` と `atlas/index.html` の `lazy.js?v=` も上げる）。`pro/pro.js` を変えたら `pro/index.html` の `pro.js?v=` も。
3. `board/reversi/sw.js` の `CACHE` を上げる（weights は DATA の扱いでキャッシュ優先のため必須）。
4. MODEL_CARD.md の概要の表（フェーズ・パターン・パラメータ数・大きさ）を v5 に。
エンジン（engine.js `decodeV5` / engine.c `w_alloc`）はこの時点で v5 対応済みなので変更不要です。

## 強さを測る（rvmatch、2026-11-12）
重みや設定の差を、**ゲームと同じ探索をネイティブで**、たくさんの互角の序盤から測ります（定石なし・時間なし。1つの序盤を先後入れ替えて2局）。
`levelmatch.js` の100局では ±30 Elo までしか見分けられませんが、これは数千局が数分で終わり、±5〜10 Elo まで見分けられます。
```sh
cd board/reversi/tools/train
cc -O3 -shared -fPIC -DENGINE_ALLOC=malloc -DENGINE_OWN_NOW -o rveng.so ../../engine.c     # エンジンをライブラリに（engine.c を変えたら作り直す）
cc -O3 -o rvmatch rvmatch.c -ldl -lz -lm
./rvmatch openings pairs.bin op10.bin                                      # 互角の序盤 3000個（10手目・黒番・評価 ±1石以内。1回だけ）
# 重みの比較：A = 今の重み、B = 新しい重み。深さ10・完全読み16・勝敗読み18 で 3000序盤×2局
./rvmatch match op10.bin --wb weights_v5m.bin.gz --n 3000
# 設定の比較（同じ重み）：A は深さ11、B は深さ10
./rvmatch match op10.bin --a 11,16,18 --b 10,16,18 --n 2000
# 先後の釣り合い：A・B を同じにして「先に打つ側の成績」を見る
./rvmatch match op10.bin --n 3000
./rvmatch match op10.bin --ma 3 --mb 2 --n 2000                           # 探索 v8 の MPC（残り深さ2から）と以前（3から）を同じ深さで（rveng.so は新しい engine.c）
```
- 出力：A の得点率・Elo・平均石差（± は標準誤差。**2倍を超えたら差がある**と見てよい）、先に打つ側／後に打つ側の別。
- `--a 深さ,完全読み,勝敗読み[,end]`（今の Lv.20 は `13,20,22,26`。4つ目は「このマス数以下なら終局まで読む」＝ `engine.js` の `lv.end`、省くと なし）、`--procs`（既定は全コア）、`--ta 0`（MPC なし）、`--games out.txt`（棋譜）。
- 先後の釣り合いは、**読み切りを始めるマス数の偶奇だけで 1〜1.5石動きます**（偶数なら黒、奇数なら白が先に読み切りに入る）。自己対局の白黒の偏りは、エンジンの良し悪しの物差しにはなりません（MODEL_CARD.md「根本原因の調査」）。

## 評価の片寄りを見る（rvtrain bias）
```sh
./rvtrain bias ../../weights.bin.gz games.bin --every 200
```
手数ごとに「教師の平均」「評価 − 教師の平均（手番側から見た片寄り）」「誤差」を出します。v4 は偶数手目 +1.8石・奇数手目 −1.8石（黒に甘い）。60フェーズで偶奇を混ぜずに学習した重みは ±0.2 石以内になるはずです。

## 道具の一覧
- `rvmatch openings | match`：重み・設定どうしの対戦（上の「強さを測る」）。
- `rvtrain extract | train | rmse | bias | check | setmpc`：取り出し・学習・誤差（`rvtrain rmse 重み 局面.bin`：4手ごとの誤差）・エンジンと同じ評価値か（`check`）・MPC の値の書き換え。
- `rvlabel label | selfplay | mpc | probe`：ゲームと同じ探索（engine.c をそのままネイティブでビルド）を全コアで（プロセスを分けて）回します。止めても同じコマンドで続きから、進み具合と残り時間を表示。
- `probe.js`：`rvlabel probe` と同じことを engine.js（engine.wasm）で。両者の出力が一致すれば、Mac で学習・計測したものとページの評価・探索が同じです（この作業機で v4・v5 とも一致を確認済み）。
- `nps.js`：重みのファイルごとの読みの速さ。
- `gen-patterns.js`：engine.js のパターン定義から `patterns.h` を作る（パターンを変えたとき）。

## おまけ：自前の教師値（必要になったら）
```sh
# 局面の一部（--take 0.005 ≒ 150万局面）を深さ14＋空き22マス以下は完全読みで付け直す（一晩、全コア）
./rvlabel label games.bin deep.bin --weights weights_v5m.bin.gz --depth 14 --exact 22 --empties 14-54 --take 0.005
# 学習に足す（:3 = その局面の重みを3倍）
./rvtrain train pairs.bin games.bin deep.bin:3 --out weights_v5b.bin.gz --init weights_v5m.bin.gz --threads 10
```
対局棋譜の終局石差よりは正確ですが、量が全体の1%未満なので効果は小さい見込みです。

## 設定の組み合わせを同じ時間で比べる（frontier.js、2026-11-19）
`rvmatch` は各側の「考えた時間」も出すようになりました。`frontier.js` は、たくさんの設定（深さ・t・読み切り・終局まで読む範囲・終局読みの誤差幅）を今の Lv.28 と対局させ、Elo と時間の表を作ります（止めても続きから）。手順と見方は `claude/reversi-mac-verification.md`。
```sh
node frontier.js run --plan stage1 --base lv28 --n 1000     # mech（枝刈りの仕組み）、stage2（組み合わせ）、extreme（今の10〜100倍の時間）。--base lv31 / lv34 で深い基準
node frontier.js table --base lv28
EDAX=…/mEdax node ../edax-anchor.js --levels 12,15,18,21 --base lv28     # Edax を同じ基準に対する物差しに（tools/edax-anchor.js）
```
- `rvmatch match … --engine a.so --engine-b b.so`：別々にビルドしたエンジンどうしの対局（`-DENDK=130`：終局読みの誤差幅を 1.3倍、`-DMPC_NONEST`：試しの読みの中では枝刈りしない、`-DMPC_PRE=200`：静的評価が境から2石以内のときだけ試す、`-DEVOFF_E=150 -DEVOFF_O=190`：評価値の手番側へのずれを補正＝空きが偶数なら −1.5石・奇数なら +1.9石（`frontier.js --plan bias`）。`frontier.js` が自動で作ります）。どれも付けないビルドは今までと同じバイナリです。

## 着手可能数なしの評価を試す（2026-11-20）
評価の追加特徴（着手可能数・潜在的着手可能数）は、1回の評価で着手生成を2回行う。外すと1局面が軽くなり、同じ時間で深く読める（Edax・Egaroucid は入れていない）。精度が落ちるぶんとの差し引きを、Edax 相手に同じ時間で比べる。`rvtrain train --ext 0` で「パターンだけ」の重みを学習できる。

```sh
cd board/reversi/tools/train && git pull
cc -O3 -o rvtrain rvtrain.c -lz -lm -lpthread
# 夜に続けて回す（1本 2〜4時間）。1本目は比較の基準（今と同じ形を同じデータ・同じやり方で学習し直したもの）
caffeinate -i sh -c '
./rvtrain train pairs.bin games.bin --out w_b30e4.bin.gz --set B --phases 30 --ext 4 --init ../../weights.bin.gz --threads 10 2>&1 | tee train_b30e4.log
./rvtrain train pairs.bin games.bin --out w_b30e0.bin.gz --set B --phases 30 --ext 0 --init ../../weights.bin.gz --threads 10 2>&1 | tee train_b30e0.log
./rvtrain train pairs.bin games.bin --out w_c60e0.bin.gz --set C --phases 60 --ext 0 --init ../../weights.bin.gz --threads 10 2>&1 | tee train_c60e0.log
for w in b30e4 b30e0 c60e0; do ./rvlabel mpc games.bin --weights w_$w.bin.gz --n 1500 --depth 12 --write w_${w}m.bin.gz | tee mpc_$w.log; done'
# 速さ（1分）と、Edax 相手の同じ時間の比較（各 約10分）
cd ../.. && node tools/train/nps.js weights.bin.gz tools/train/w_b30e4m.bin.gz tools/train/w_b30e0m.bin.gz tools/train/w_c60e0m.bin.gz --depth 13 --rounds 3
E=~/edax-reversi/bin/mEdax-armv8.5-a
for w in b30e4m b30e0m c60e0m; do EDAX=$E node tools/edax-anchor.js --levels 18 --n 150 --bases "17,20,22,26;18,22,24,28;20,22,24,28" --weights tools/train/w_$w.bin.gz; done
node tools/edax-anchor.js --table
EGAROUCID_DIR=~/Egaroucid/bin node tools/edax-anchor.js --opp egaroucid --levels 18 --n 300 --bases "18,22,24,28;19,22,24,28"   # 相手を Egaroucid for Console に（1スレッド・定石なし。結果は同じ表に Egaroucid の段として出る）
NEURAL=~/neural-reversi/target/release/cli node tools/edax-anchor.js --opp neural --levels 10,14,18 --n 20 --base 18,22,24,28   # 相手を Neural Reversi（GTP）に。準備は claude/reversi-mac-verification.md 検証H
```
見るところ：`--table` で、同じ時間のところの Elo が `w_b30e0m`／`w_c60e0m` のほうが今の評価・`w_b30e4m` より高いか。高ければ公開の評価を入れ替える（`weights.bin.gz`、MPC の幅、Praline の一致の約束の更新が要る）。

## 10億局面級の学習（2026-11-22）
これまでの学習は、手元の対局棋譜（約5,200万局）から局面を20%だけ抜き出した約3億局面でした。抜き出す割合を上げると同じデータから約12〜13億局面になります（Egaroucid は18億以上、Kalmia は約13億）。全部をメモリに載せると 64GB に収まらないので、局面を**手数ごとのファイル**に分けて書き出し、学習は今の段に要る手数だけ読みます（`rvtrain extract <フォルダ>/`・`rvtrain train <フォルダ>`。1本のファイルからの学習と同じ重みになることを確認済み）。

置き場所は外付けディスク（約21GB）。評価の形は今と同じ（パターンB・着手可能数あり）で、段だけ1手ごと（60段）にします（手番側への偏りが出ない形）。1手あたり約4,700万局面あるので、前後の手数を混ぜる窓は使いません（`--window 0`）。

```sh
cd board/reversi/tools/train && git pull
cc -O3 -pthread -o rvtrain rvtrain.c -lz -lm
D="/Volumes/Orico A 8TB/shogi_data/reversi_data"
mkdir -p "$D"
# 1) 局面の取り出し（1〜2時間の見込み。途中で止めたら "$D/games90" を消してやり直す）
caffeinate -i ./rvtrain extract "$D/games90/" --games --skip auto --frac 0.9 ~/data/Egaroucid_Train_Data_v0002_0 ~/data/Egaroucid_Train_Data_v0002_1
du -sh "$D/games90"
# 2) 学習2本（続けて。1本目＝13億局面：一晩〜半日の見込み、2本目＝比較の基準：同じやり方で今までの約3億局面、1〜2時間）
caffeinate -i sh -c '
./rvtrain train pairs.bin "'"$D"'/games90" --out w_b60e4_13.bin.gz --set B --phases 60 --ext 4 --window 0 --init ../../weights.bin.gz --threads 10 2>&1 | tee train_b60e4_13.log
./rvtrain train pairs.bin games.bin --out w_b60e4_3.bin.gz --set B --phases 60 --ext 4 --window 0 --init ../../weights.bin.gz --threads 10 2>&1 | tee train_b60e4_3.log
for w in b60e4_13 b60e4_3; do ./rvlabel mpc games.bin --weights w_$w.bin.gz --n 1500 --depth 12 --write w_${w}m.bin.gz | tee mpc_$w.log; done'
# 3) 比較（Edax 相手、同じ時間。各 約20分。1,000局ずつ＝誤差 約±9）
cd ../.. && E=~/edax-reversi/bin/mEdax-armv8.5-a
for w in b60e4_13m b60e4_3m; do EDAX=$E node tools/edax-anchor.js --levels 18 --n 500 --bases "18,22,24,28" --weights tools/train/w_$w.bin.gz; done
EDAX=$E node tools/edax-anchor.js --levels 18 --n 500 --bases "18,22,24,28"
node tools/edax-anchor.js --table
```
- メモリの目安：13億局面の学習で 15〜20GB。
- 見るところ：`w_b60e4_13m`（13億）が `w_b60e4_3m`（3億、同じやり方）と今の評価を、同じ時間で上回るか。上回れば公開の評価を入れ替え、そのあと定石を新しい評価で作り直す。
- 学習の途中経過は `train_b60e4_13.log`（段ごとの検証誤差）。3億のときより検証誤差が下がっているかも見る。

## 評価の圧縮の試作（`netz/`、2026-11-23）
パターンの表を小さなネットの出力として学習し、配信を小さくする試み（読み込み時に今と同じ表へ展開するので読みは変わらない）。まだ試作で、公開物には入っていない。結果と測り方は `claude/reversi-mac-verification.md`「検証F」。
```
pip install torch numpy
node netz/netz-conv.js train.x <学習用の局面.bin…> && node netz/netz-conv.js valid.x <検証用の局面.bin>
python3 netz/netz.py 64 64 3000 e64          # → e64.pt（ネット）、e64.bin.gz（展開した表。edax-anchor.js --weights で対戦できる）
EDAX=… node netz/netz-acc.js <検証用の局面.bin> 200 16 ../../weights.bin.gz e64.bin.gz
```
- 局面は `rvtrain extract` の 17バイト形式。手数ごとに均等に取る（ファイルの先頭や末尾だけを取ると、元データの並びのせいで偏る）。
- `*.x`・`*.pt` は置かない（`.gitignore`）。

## 評価をパターン入力のネットにする試作（`netz/pnet.py`、2026-11-23）
今の評価は「パターンごとの表の値の和」。これを「パターンごとのベクトルの和 → 小さな全結合層」に変えて精度が上がるかを見る（計画書「次の大きなてこの調査」A）。まだ学習と精度の比較だけで、エンジンには入っていない。
```sh
# Mac。1回だけ：
cd ~/Documents/GitHub/aicoding/board/reversi/tools/train && git pull
python3 -m venv ~/venv-reversi && source ~/venv-reversi/bin/activate && pip install torch numpy
cc -O3 -o rvx netz/rvx.c -lz
D="/Volumes/Orico A 8TB/shogi_data/reversi_data"
./rvx "$D/games90" "$D/pn_train.x" --every 4            # 約3億局面・40GB（数分〜十数分）
./rvx "$D/games90" "$D/pn_valid.x" --every 400 --skip 1   # 検証用 約300万局面（学習用と重ならない）
# 学習（大きさ3通り＋今の表への補正1通り。続けて回す）
cd "$D" && N=~/Documents/GitHub/aicoding/board/reversi/tools/train/netz
for d in 32 64 128; do h=32; [ $d = 32 ] && h=16      # zsh でも動く書き方（"32 16" を set -- で分ける形は zsh では分かれない）
  caffeinate -i python3 $N/pnet.py $d $h 40000 pn_$d --seq --train pn_train.x --valid pn_valid.x --ref $N/ref 2>&1 | tee pn_$d.log; done
caffeinate -i python3 $N/pnet.py 64 32 40000 pn_r64 --residual --seq --train pn_train.x --valid pn_valid.x --ref $N/ref 2>&1 | tee pn_r64.log
```
- `--ref netz/ref`：Edax レベル16 の値を付けた6,000局面（`ref.x`・`ref.ref`、リポジトリに同梱。`netz-ref.js` で作ったもの）。出力の「vs Edax」の行が、今の表（最初の `tables` の行）より小さくなるかを見る。
- 40000 歩 × 16384 局面 ＝ 約6.5億局面ぶん（3億局面を約2周）。
- 出力：`pn_*.pt`（ネット）、`pn_*.log`。ログの最後の数行（`tables` と最後の `step` の2行ずつ）を送る。

### ネットをエンジンで動かす（2026-12-02 は試験ビルド `pn`。2026-12-03 から標準のエンジンがネットの塊を読む）
> 2026-12-03 以降：試験ビルド `pn` は無い。塊は `--weights`（または `--pnet`）でそのまま渡せる。`pn-match.js` は `--a 塊 --b 表の重み`。下のコマンドは当時の記録。

`engine.c` に `-DPNET` の試験ビルド（`tools/variants/engine_pn.wasm`）。表を読み込んだあとにネットの塊（blob）を渡すと、評価だけがネットに替わる（読みは同じ）。付けなければ公開中の wasm と同じバイナリ。
```sh
cd ~/Documents/GitHub/aicoding/board/reversi && git pull && source ~/venv-reversi/bin/activate
D="/Volumes/Orico A 8TB/shogi_data/reversi_data"
python3 tools/train/netz/pnet-export.py "$D/pn_32.pt" tools/train/pn32.bin --bits 16      # ネット → エンジン用の塊（26MB。--bits 8 なら 13MB）
node tools/pn-match.js --pnet tools/train/pn32.bin --cfg 12,18,20,22 --n 200               # 表と同じ設定で対局（時間の比も出る。約2分）
E=~/edax-reversi/bin/mEdax-armv8.5-a
EDAX=$E node tools/edax-anchor.js --levels 18 --n 500 --bases "17,22,24,28;18,22,24,28" --pnet tools/train/pn32.bin
node tools/edax-anchor.js --table
```
- 速い経路があるのは 32次元・全結合16 と 64次元・全結合32（8ビット・16ビットとも）。ほかの大きさは動くが遅い。`pnet.py --noext` で学習したネットは `pnet-export.py … --noext` で書き出す（評価の中の着手生成を省く）。`--eg`・`--nb` を変えたネットはエンジンでは未対応。
- Multi-ProbCut の幅は表のものをそのまま使っている（ネット用の測り直しは未実施。`--mpc A,B,C` で渡せる）。

### 形の改良の2巡目（2026-12-02）
32次元のネットが Edax 相手に同じ時間で表を +49 Elo 上回ったので、評価1回の重さを変えずに精度が上がる形を探す。7通りを続けて学習する（1本 20〜30分）。
```sh
cd ~/Documents/GitHub/aicoding/board/reversi/tools/train && git pull && source ~/venv-reversi/bin/activate
sh netz/round2.sh "/Volumes/Orico A 8TB/shogi_data/reversi_data"
```
最後に出る「summary」をそのまま送る。途中で止めても、同じコマンドで終わっていない分から再開する（やり直すときは `FORCE=1 sh …`）。

### ネット用の枝刈りの幅（`tools/pn-mpc.js`、2026-12-02）
Multi-ProbCut の幅（浅い読みと深い読みの値のずれ）は評価ごとに違う。表の幅は `rvlabel mpc` で測って重みファイルに入れているが、ネットは wasm でしか動かないので同じ測り方を JS で用意した。
```sh
cd ~/Documents/GitHub/aicoding/board/reversi
node tools/pn-mpc.js "/Volumes/Orico A 8TB/shogi_data/reversi_data/sample/s_valid.bin" --pnet tools/train/pn32.bin --n 1500 --depth 12     # 局面は rvtrain の17バイト形式（手数ごとに均等に取った260万局面）
```
最後の行の `--mpc A,B,C` を `edax-anchor.js`・`pn-match.js` に渡す。作業機（600局面・深さ12、同じ局面）では、表 397.74,-0.080,-4.090 に対しネット32次元 364.83,-3.684,-2.902（深さ7以上でずれが 1〜1.5割小さい＝その分強く切れる）。

### 公開版に入れるネットの学習（2026-12-03）
形は 32次元・全結合16・8ビットで確定（計画書「A の結果その7」）。学習データを作り直してから（`rvx` が各ファイルを16か所から交互に読むようになった。前は各ファイルの末尾＝別の種類の対局が学習ファイルの最後に固まっていた）、2倍の長さで学習する。
```sh
cd ~/Documents/GitHub/aicoding/board/reversi/tools/train && git pull && source ~/venv-reversi/bin/activate
cc -O3 -o rvx netz/rvx.c -lz
D="/Volumes/Orico A 8TB/shogi_data/reversi_data"
./rvx "$D/games90" "$D/pn_train.x" --every 4 && ./rvx "$D/games90" "$D/pn_valid.x" --every 400 --skip 1
cd "$D" && N=~/Documents/GitHub/aicoding/board/reversi/tools/train/netz
caffeinate -i python3 $N/pnet.py 32 16 80000 pn_final --qat 96 --seq --train pn_train.x --valid pn_valid.x --ref $N/ref 2>&1 | tee pn_final.log
cd ~/Documents/GitHub/aicoding/board/reversi
python3 tools/train/netz/pnet-export.py "$D/pn_final.pt" tools/train/pnfinal.bin --bits 8
node tools/pn-mpc.js "$D/sample/s_valid.bin" --pnet tools/train/pnfinal.bin --n 1500 --depth 12
```
送るもの：`pn_final.log` の最後の3行と、`pn-mpc` の最後の行（`--mpc A,B,C`）。

### 正解の付け方の試験：対局結果と、自前の読みの値（`netz/relabel-pilot.sh`、2026-12-04）
今の正解は「その局面から打った対局の最終石差」。これを自前のエンジンの読みの値に替える（または混ぜる）と精度が上がるかを、同じ局面・同じ形のネットで比べる（計画書「E 2. 正解の付け方」）。
```sh
cd ~/Documents/GitHub/aicoding/board/reversi/tools/train && git pull && source ~/venv-reversi/bin/activate
sh netz/relabel-pilot.sh "/Volumes/Orico A 8TB/shogi_data/reversi_data"
```
- `sample/train.bin`（2,080万局面）を公開中のエンジンと評価で読み直す（深さ10、残り16マス以下は完全読み。`rvlabel label`、全コア）。進み具合と残り時間が出る。止めても同じコマンドで続きから。
- そのあと、同じ局面で 32次元のネットを3回、最初から学習する（各8,000歩）：`o` 対局結果、`s` 読みの値、`h` 2つの平均。
- 最後の「summary」をそのまま送る。見るのは `vs Edax … | all`（Edax の値との差。小さいほど良い）が `o` より `s`・`h` で小さくなるか。
- `rvlabel` はネットの重み（`weights.bin.gz` v6、`pnet-export.py` の `.bin`）を読めるようになった。評価の値はページのエンジンと一致（2,000局面で確認）。SIMD なしの計算なので、読みの値は 1/100 石の丸めで違うことがある。
- `pnet.py`：公開の重みがネットになったので、既定では「tables」の行（表との比較）を出さない。出すときは `--weights <v5 の表のファイル>`。

### 定石ありで外の相手と対局する（`edax-anchor.js --book`、2026-12-05）
これまでの対局は決まった序盤から「定石なし」。定石の効き目を外の相手で測るときは `--book`：初期局面から始め、自前はページと同じように定石の手（最善から 0.3石以内を乱数で）を選び、定石を抜けたら読む。相手は定石なし。
```sh
cd ~/Documents/GitHub/aicoding/board/reversi && git pull
git show 0975f6dc^:reversi/book.bin > /tmp/book-v3.bin        # 前の定石（v3、44,343局面）
N=~/neural-reversi/target/release/cli
NEURAL=$N node tools/edax-anchor.js --opp neural --levels 15 --n 300 --base L30 --book book.bin          # 今の定石（v6）
NEURAL=$N node tools/edax-anchor.js --opp neural --levels 15 --n 300 --base L30 --book /tmp/book-v3.bin  # 前の定石
NEURAL=$N node tools/edax-anchor.js --opp neural --levels 15 --n 300 --base L30                          # 定石なし・いつもの序盤（参考）
```
- `--n` は組の数（黒番・白番で1局ずつ）。変化は自前の定石の乱数だけなので同じ棋譜が何度も出る。出力に「別々の棋譜」の数が出て、± は別々の棋譜を1回ずつ数えた値。
- 黒番・白番の得点率が分かれて出る（定石の黒番の弱さが実戦でどれだけ響くか）。

### 持ち時間モードの試作を測る（`edax-anchor.js --clock`、2026-12-05）
エンジンの `think` に `opts.clock = { left: 残りミリ秒, cap: 1手の上限 }` を渡すと、固定の深さの代わりに残り時間から1手ごとの設定を作る（`engine.js` `clockLevel`。渡さなければ今までどおり）。同じ合計時間で今のレベルより強いかを測る：
```sh
cd ~/Documents/GitHub/aicoding/board/reversi && git pull
E=~/edax-reversi/bin/mEdax-armv8.5-a
EDAX=$E node tools/edax-anchor.js --levels 21 --n 150 --base L32 --clock 9      # 比べる相手：Lv.32 固定（8.66秒、+74 ± 14）
EDAX=$E node tools/edax-anchor.js --levels 21 --n 150 --base L34 --clock 19     # 比べる相手：Lv.34 固定（19.0秒、+120 ± 16）
```
- 出力に、実際に使った時間（1局）、1手の最長（平均・最大）、持ち時間を超えた対局の数が出る。
- `--base` のレベルは枝刈りの強さと定石の幅だけを決める。`--cap 秒` で1手の上限、`--book book.bin` と組み合わせると初期局面から定石ありで測れる。

#### サーバーの時計（フィッシャー方式）で測る（`--inc`・`--margin`）
```sh
EDAX=$E node tools/edax-anchor.js --levels 21 --n 50 --base L34 --clock 60 --inc 1 --margin 0.1     # 持ち時間 60秒＋1手 1秒、余白 0.1秒
```
`--inc` か `--margin` を付けると「実際の時計」として扱う：時計に残っている時間（余白と、読みが止まるまでの遅れ 50ms を引いた分）の 80% を1手の上限にし、読み切りの 2秒の下限も使わない。出力の「持ち時間を超えた対局」が 0 であることを確かめる。

#### 両者が同じ時計で対局する（`--both`）：同じ時間での比較はこれで測る
```sh
cd ~/Documents/GitHub/aicoding/board/reversi && git pull
E=~/edax-reversi/bin/mEdax-armv8.5-a; N=~/neural-reversi/target/release/cli
EDAX=$E   node tools/edax-anchor.js --levels 0 --n 100 --base L34 --clock 60 --both                 # Edax と：どちらも 1局 60秒
NEURAL=$N node tools/edax-anchor.js --opp neural --levels 0 --n 100 --base L34 --clock 30 --both    # Neural Reversi と：どちらも 1局 30秒
NEURAL=$N node tools/edax-anchor.js --opp neural --levels 0 --n 100 --base L34 --clock 20 --inc 1 --both   # フィッシャー方式：20秒＋1手 1秒
```
- 相手も同じ持ち時間（と同じ加算）で、それぞれ自分の時間配分で打つ。`--levels 0` は「レベルなし」の印。
- Edax：1手ごとに `-l 60 -game-time <時計の残り>` で呼ぶ（Edax 自身の対局用の時間配分）。時計から引くのは Edax が表示する読みの時間。加算は知らないので Edax 相手には付けない。Edax の対局サーバー用の作りと同じく、残りが1分超なら 10秒、10秒超なら 2秒少なく伝える。1秒未満は伝えられないので、短い時計では Edax が少し超える（30秒で平均 0.3秒）。**1分以上を使う**。
- Neural Reversi：`time_settings 秒 加算 0` を対局ごとに1回、`time_left` を毎手。秒単位なので時計は切り捨て。
- 出力：両者の実際の時間、こちらの1手の最長、どちらかの時計が切れた対局の数。こちらは実際の時計の扱い（切らさない作り）。


### 勝敗読みの見積もりに形勢を入れる（`CLOCK.SCEST`）を同じ時計で測る
```sh
cd ~/Documents/GitHub/aicoding/board/reversi && git pull
N=~/neural-reversi/target/release/cli
NEURAL=$N node tools/edax-anchor.js --opp neural --levels 0 --n 100 --base L34 --clock 30 --both --ck "SCEST=1"
```
比べる相手は、付けない場合の結果（Neural Reversi の得点率 60%、Elo +70 ± 15、2026-12-05）。

### 定石の序盤だけ幅を広げる（`--bme 0.8,6`）を同じ時計で測る
```sh
cd ~/Documents/GitHub/aicoding/board/reversi && git pull
N=~/neural-reversi/target/release/cli
NEURAL=$N node tools/edax-anchor.js --opp neural --levels 0 --n 300 --base L34 --book book.bin --clock 20 --cap 4 --both
NEURAL=$N node tools/edax-anchor.js --opp neural --levels 0 --n 300 --base L34 --book book.bin --clock 20 --cap 4 --both --bme 0.8,6
```
見るところ：自前の得点率と、別々の棋譜の数。

### Neural Reversi のブラウザ版（Lite）を相手に測る（`--opp lite`、2026-12-08）
相手として動かすだけ（GPL v3。コード・重みは本作に入れない）。本作と同じく wasm を node で動かすので、同じ機械・同じ wasm・1スレッドの比較になる。Lite 版には時計がないので、Lite はレベル（1〜24＝中盤の読みの深さ）、自前は持ち時間で、**使った時間が近い組み合わせ**で比べる。序盤は初期局面からでたらめに10手進めた局面のうち、自前の読みで互角から3石以内のもの（組ごとに同じ局面を先後入れ替え）。

Mac の準備（1回だけ。Rust は Neural Reversi のビルドで入っている）：
```sh
cd ~ && git clone https://github.com/natsutteatsuiyone/neural-reversi-wasm.git && cd neural-reversi-wasm
curl -LO https://github.com/natsutteatsuiyone/neural-reversi-weights/releases/latest/download/eval_wasm-9c7b9796.zst
rustup target add wasm32-unknown-unknown && cargo install wasm-pack
RUSTFLAGS="-C target-feature=+simd128,+relaxed-simd" wasm-pack build --target nodejs --out-dir pkg-node-relaxed --release
ls -la pkg-node-relaxed/web_bg.wasm        # 約 36 MB
```
（重みのファイル名は `src/eval.rs` に書いてあるものに合わせる。）

まず Lite の各レベルが Mac で1局に何秒使うかを見る（数分）：
```sh
cd ~/Documents/GitHub/aicoding/board/reversi && git pull
L=~/neural-reversi-wasm/pkg-node-relaxed
for l in 14 16 18 20; do LITE=$L node tools/edax-anchor.js --opp lite --levels $l --n 12 --base L29 | grep 得点率; done
```

### 評価の精度の再開・段階0：大きいネットで上限を見る（2026-12-08）
今のデータのまま、256次元・全結合32・1手ごとに60組のネットを学習して、Edax の値との差（`vs Edax … | all`）が 32次元の 3.39（4万歩）からどこまで下がるかを見る。配る大きさの試験ではなく、頭打ちの原因が「データ」か「大きさ」かを分けるための1本。
```sh
cd ~/Documents/GitHub/aicoding/board/reversi/tools/train && git pull && source ~/venv-reversi/bin/activate
D="/Volumes/Orico A 8TB/shogi_data/reversi_data"; N=~/Documents/GitHub/aicoding/board/reversi/tools/train/netz
cd "$D" && caffeinate -i python3 $N/pnet.py 256 32 40000 pn_c256 --nb 60 --seq --train pn_train.x --valid pn_valid.x --ref $N/ref 2>&1 | tee pn_c256.log
```
送るもの：`pn_c256.log` の最後の5行（途中で遅すぎる場合は、最初の数行に出る1,000歩あたりの時間）。

### 評価の精度・段階1：大きいネットを今の大きさに詰める（蒸留、2026-12-09）
段階0の大きいネット（`pn_c256.pt`、配らない）を「教師」にして、配る大きさ（32次元・全結合16、8ビットで約13MB）の「生徒」を学習する。正解を対局結果（1局の最後の石差。同じ局面でも筋しだいで大きくぶれる）から、教師の評価値（なめらか）に替える。教師は学習中に GPU で1バッチずつ計算するので、読み直しの時間は要らず、データはいくらでも増やせる。
- 2026-12-05 の「読みの値を正解にする」試験（±0 Elo）との違い：あちらは「浅い読みの結果」を先取りするだけで、対局では実際に読むので上乗せにならなかった。こちらは読みでは得られない「大きいネットの局面の見方」を写す。
- 段階0で大きいネットが 3.0 前後まで下がったときに行う（3.2 前後のままなら教師が今と同じ水準なので行わない）。
```sh
cd ~/Documents/GitHub/aicoding/board/reversi/tools/train && git pull && source ~/venv-reversi/bin/activate
D="/Volumes/Orico A 8TB/shogi_data/reversi_data"; N=~/Documents/GitHub/aicoding/board/reversi/tools/train/netz
cc -O3 -o rvx netz/rvx.c -lz && ./rvx "$D/games90" "$D/pn_train2.x" --every 2   # 学習用を2倍（約6億局面・約80GB）
cd "$D"
# 生徒：教師の値 100%（tmix 1）と、教師 70%＋対局結果 30%（tmix 0.7）の2本。どちらも公開ネットと同じ形・同じ8ビットの学習
for m in 1 0.7; do caffeinate -i python3 $N/pnet.py 32 16 120000 pn_kd$m --qat 96 --seq --train pn_train2.x --valid pn_valid.x --ref $N/ref \
  --teacher pn_c256.pt --tdim 256 --thid 32 --tnb 60 --tmix $m 2>&1 | tee pn_kd$m.log; done
cd ~/Documents/GitHub/aicoding/board/reversi
for m in 1 0.7; do python3 tools/train/netz/pnet-export.py "$D/pn_kd$m.pt" tools/train/pnkd$m.bin --bits 8
  node tools/pn-mpc.js "$D/sample/s_valid.bin" --pnet tools/train/pnkd$m.bin --n 1500 --depth 12 | tail -1; done
```
送るもの：`pn_kd1.log`・`pn_kd0.7.log` の最後の3行と、`pn-mpc` の最後の行（2本分）。採否は、MPC の値を入れて書き出したものを公開ネットと同じ時計で対局して決める（`rvmatch`、設定 18,22,24,28、1000局。誤差の数字だけでは決めない）。

### 評価の精度・段階2：学習データを自前の自己対局で作る（2026-12-09）
段階0で「頭打ちはデータ側」と出たので、Neural Reversi のやり方で学習データを作る：でたらめな序盤（8〜20手）のあと、両者とも**レベルと同じ読み（深さ12・残り21マスから完全読み）**で打つ自己対局。局面ごとに**読みの値と対局結果の両方**を記録し、学習のときに混ぜる割合を決める（`rvlabel gen`）。
- 12-05 の「正解の付け方」（同じ局面の値を付け直す、±0）との違い：局面そのものが新しい（強い手の筋の局面＝実際の対局に近い）。教師値も、残り21マス以下は正確な値、それより前も深さ12の読み。
- 速さ：作業機（x86 2.1GHz）で1コア 毎秒約26局面（1局 約45局面）。Mac の全コアで1日 数千万局面の見込み（最初に測る）。
- 採否：いつもどおり、今の公開ネットと同じ設定で1000序盤×2局（`pn-match.js`、18,22,24,28）。誤差の数字だけでは決めない。

```sh
cd ~/Documents/GitHub/aicoding/board/reversi/tools/train && git pull && source ~/venv-reversi/bin/activate
D="/Volumes/Orico A 8TB/shogi_data/reversi_data"
cc -O3 -o rvlabel rvlabel.c -lz -lm
# 1) 自己対局（止めても同じコマンドで続きから。--games を増やせば、同じフォルダに続きを足せる）
caffeinate -i ./rvlabel gen "$D/sp1" --weights ../../weights.bin.gz --games 3000000
# 2) 試験：ここまでの自己対局を今の学習データ（games90 の 1/4）に混ぜて、公開ネットと同じやり方で学習し直し、公開ネットと対局
sh netz/sp-pilot.sh "$D" sp1            # 3つ目に混ぜる割合（読みの値の重み、既定 0.5）
```
- `rvlabel gen`：`--depth 12 --exact 21 --random 8-20 --balance 12`（最初に読んだ値が ±12石を超える序盤は捨てる。作業機では約4割が残る。`--games` は捨てた分も数えるので、300万で約120万局・約5,000万局面）が既定。進み具合は局の数で出る。`--procs N` でコア数を減らせる。出力は `sp1/gNN.bin`（1局面24バイト：局面・読みの値・対局結果・手数）。
- `rvlabel gen-export sp1 [sp2 …] out/ --mix 0.5`：rvtrain の手数ごとのファイル（17バイト）に。読みの値と結果のずれを手数ごとに表示する。
- `rvx … --add フォルダ[:M]`：別のフォルダの手数ごとのファイルを、M 局面に1つ（既定は全部）同じ .x に混ぜる。
- `netz/sp-pilot.sh`：書き出し → 混ぜた .x（約50GB）→ 学習（8万歩、約1時間）→ 枝刈りの幅を測って書き出し → 対局、を続けて行う。各段は出力があれば飛ばす（`FORCE=1` でやり直し）。
