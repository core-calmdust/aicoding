# GHOST TRAIN NEOGEO版ROM（neogeo/ghost/）仕様

BITBOX ARCADE の「GHOST TRAIN」（bitbox/games/ghost、`claude/bitbox-ghost-spec.md`）の NEOGEO（AES/MVS）版。
ぺったんたん！NEOGEO版（neogeo/mochi、`claude/neogeo-mochi-spec.md`）と同じ道具立て（ngdevkit の C ランタイムと
nullbios、Geolith のコア）で、ゲームの処理はブラウザ版 game.js を C に移したもの。開発中（公開前）。

## 0. 方針（2026-12-15 こあ「スーファミ、PCエンジン、ネオジオでとりあえずやってみたい」）

- 絵と曲はブラウザ版のコードを headless で動かして取り込む（ブラウザ版が変われば作り直しで追従する）。
- 半透明（光・霧・霊気）はハードの範囲で：ディザ（ngact.js ditherAlpha）、パレットバンク1（フラッシュ）、パレットの
  書き換え（暗転）。
- GPL のコード・ライブラリは使わない。ngdevkit のリンクスクリプト（LGPL）はインストールしたものを使い、写さない。

## 1. 構成とビルド

- `sh neogeo/ghost/build.sh` → `neogeo/ghost/ghosttrain.neo`（P 2MB・C 16MB・S・M1・V）。ROM は今はコミットしない。
- `node neogeo/ghost/tools/ngart.js`（約7分）：data/gfx__bank.c（絵の表、P ROM の 0x200000 側：ファイル名 `*__bank*`
  は ngdevkit.ld の EXCLUDE_FILE で P2 に入る）・data/scrdat.c（画面の表示リスト）・data/gfx.h と C ROM。
- gcc は `-fno-store-merging -fdisable-rtl-combine`（理由はメガドラ版 spec §1）。変数どうしの掛け算・割り算は
  md.h の mulu16・udiv16 等を使う。
- 試験ビルド：`STAGETEST=i`・`AUTOJUMP=1`・`NODIE=1`・`GOALTEST=d`（ゴールの d px 手前から）・`SCRTEST=1|2`
  （コンティニュー／ゲームオーバーから）・`SONGTEST`・`SFXTEST`・`SOLO`・`PERF=1`・`NOLAY=k`・`OUT=path`。
- `node tools/run.js rom frames --png-every N dir [--plan plan.txt]` でサイトのコアを回して撮る。

## 2. 画面とスプライト

- 320×224。ブラウザ版の画面 y から 8 を引く（VY0）。HUD は fix レイヤー（上2行・下2行、下段はブラウザより 8px 上）。
- スプライト番号：1..84 背景の4層（遠景と空・月・中景・通り過ぎる大物。大物が 'far' なら中景の後ろ、'mid' なら前：
  layer.c の PO[]）、85..132 背景の動く物（amb.c）、133..153 レール、154..380 キャラ・画面（前のものほど大きい番号）。
  1ライン96本の上限を超えると前のものから消えるので、画面を足したら tools 相当の lines.js で数える。
- 背景の層（layer.c）：16px の列を21スロットに回して置き、変わった列だけ V ブランクでタイルを書く。動く背景は
  位相ごとの帯（LBand、tools/ngamb.js）。
- 通り過ぎる大物（scenery.js、7面・9〜16面）：tools/ngsc.js が1面の3つを1本の帯（5つ目の層）に焼く。動きは周期
  （既定 384 フレーム、時計 360・墓地 480、6 フレームごと）に整数回で回るよう速さを数 % 直す。`stay` の大物が止まる
  所で層ごと止める（omax）。

## 3. 画面（切符・精算・コンティニュー・ゲームオーバー）

- tools/ngscr.js がブラウザ版の描画関数をソースの文字列置換で層（`__L.b`…`__L.e`）に分け、毎フレーム記録する。
  絵は重複を除き、動く物は量子化（光の角度 0.04rad、暗転の半径 4px、鎖の揺れ）。D.spr はそれぞれ1枚の絵。
- tools/ngscrdat.js が列（SC_COL）・絵（SC_FR）・表示リスト（変種ごと、フレームごと）に。src/scr.c が表示する。
  ゲームで変わる文字（ラウンド、集計、CREDIT、SCORE）はタグで残し C が書く（語の絵＋数字は2文字1列）。
- 画面の絵は HUD の手前（ブラウザと同じ）：列の左右半分ごとの描画行で隠す fix セルを決める（hud.c hide）。
- 背景の暗転（K.dim）は actor・背景のパレットを ngsys.c pal_dim_work で '1' に寄せる（32パレット／フレーム）。
- コンティニュー数はいつも2（ブラウザの contStock は使わない）。

## 4. 音

- YM2610。曲・効果音はブラウザ版 music.js を tools/ngmusic.js で変換（全14曲・効果音53）。

## 5. 残り

- タイトル・キャスト・BEST 10・モード選択・ストーリー・屋敷のマップ・ネーム入力・THE END・チュートリアルの文字。
- arcade/retro/ への登録（dev: true）、ROM の置き場、公開時に NEW。
