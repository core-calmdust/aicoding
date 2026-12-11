# ぺったんたん！ ファミコン版ROM（famicom/mochi/）仕様

BITBOX ARCADE の「ぺったんたん！ / PETTANTAN! – Dango Collector」（bitbox/games/mochi、仕様は bitbox-spec.md）を
アーケード版の原作として、実機・エミュレータで動く .nes ROM にしたもの。ブラウザ版のファイルは触らない（別スレッドが改修する）。

## 0. 方針（ユーザー決定 2026-12-11）

- マッパーは VRC6（拡張音源込み）でよい。iNES mapper 26（VRC6b）、PRG 256KB＋CHR 256KB、$6000 に 8KB バッテリーRAM（セーブ）。
  - mapper 24 でなく 26 なのは、FCEUX が 24 に PRG-RAM を割り当てないため。26 はレジスタの xxx1/xxx2 が入れ替わる（`src/nes.inc` の `VRC_R0-7`・`VRC_LO/HI`）。
- タイトルは日本語「ぺったんたん！」、英語「PETTANTAN! – Dango Collector」。キャラ名はツキミ（TSUKIMI）・クロバネ・ゆらりん・ぽんたん・あおべえ・ころりん（ブラウザ版と同じ）。
- 面・ルール・点数はアーケード版から移す。絵は PPU の制限に合わせて描き直す。曲・効果音はブラウザ版のデータそのものから作る。
- 成果物 `famicom/mochi/pettantan.nes`（リポジトリに置く）。サイトで遊べるようにするかは別途。

## 1. 構成とビルド

- `build.sh`：`tools/build-stages.js`（面→`src/gen/stages.inc`）、`build-tables.js`、`build-music.js`（曲・効果音・DPCM）、`build-chr.py`（CHR・絵・メタスプライト）、ca65/ld65（apt cc65）。
- 画面：256×240、面は32列に組み直し（`tools/stages.js`）。HUD は行1-2（NTSC で上8pxが隠れるため）、ネームテーブルは1行下げて scroll y = 8。
- 物理は 8.8 固定小数点の参照モデル `tools/phys.js`（ROMと同じ式）。`node tools/reach.js [面] [--map]` で全団子・うちわ・止まり木に届くか検査。
- PRG：bank 0 GAME（ほぼ満杯）、1 GAMEDATA、2 SCREENS、3 SCRDATA、4 BONUS（ボーナス面＋HUD中央）、6-9 絵、10-13 音楽。$C000 は常に piece 29（DPCM と表）、$E000 固定。
- 確認：FCEUX（apt fceux）を Xvfb で `tools/run-fceux.sh <plan>`（各行「フレーム数 ボタン [png]」、`W addr val`、`L file`＝音レジスタのログ）。ボーナス面だけの試験ビルドは `ca65 -D BONUS_TEST`。

## 2. 音

- `tools/build-music.js` が bitbox の `music.js`＋`chip.js` を Node で読み、全13曲・効果音33・DPCM 6本を書き出す（ブラウザ版の曲が変われば再ビルドで追従）。
- ドライバ `src/driver.s` は `chip-worklet.js` と同じ動き。2A03（パルス2・三角・ノイズ・DPCM）＋VRC6（パルス2・ノコギリ）。効果音は VRC6 パルス1/2＋ノイズを使い、主旋律・伴奏・ベースは消えない。
- 検証：`node tools/snd-check.js cmp <log> <曲>` でブラウザ版とフレーム照合（全曲・全効果音で不一致0）、`render` で ROM の音を WAV に。

## 3. ボーナス面 MOCHI BOUNCE（周回の間、契約を破ったあと。EASY はこのあと THE END）

- ルールはアーケード版（startBonus / stepBonus / bonusMove）どおり：3つの餅クッション（白・桜・よもぎ）で跳ね、沈む間に A で1段高く（最大4段、MAX!）、遅れや ↓ で1段低く。団子1つ100点、全部で PERFECT 10000点。ぜんざいに落ちるか時間切れ（30秒、EASY 45秒）で終わり。
- 256px に合わせた配置：クッション x 8-56 / 104-152 / 200-248、上面 y 196、団子35個（5段、8px 格子、各段に必要な跳ね段はアーケードと同じ）。
- 画面は VRC6 のスキャンライン IRQ で y188（黒い行）で分割。上は月夜（昇る満月・丘・星）と団子、下は R0-R2 が各クッションのへこみ（d = -4..8 の13枚、白は専用、桜・よもぎは共通）、R3 がぜんざい椀の4コマ。
- パレット：0 団子＋桜、1 漆の椀と三方、2 よもぎ、3 HUD・白い餅・月・丘。
- スプライト：R6 を専用バンク（NICE!/MAX!・湯気・ぜんざいのしぶき）に差し替え。ぜんざいに落ちたツキミは BG の後ろ（椀に隠れる）。

## 4. HUD

- 左：1UP・残機・スコア。右：BONUS とその残り。
- 中央はアーケード版と同じく約3秒ごとに交互（こあ 2026-12-11）：「STAGE n」（2周目から「STAGE r-n」）＋面の名前 ↔ 「HI-SCORE」＋ベスト。新しい面は STAGE 側から。
- 256px では中央と重なるため、HUD のうちわメーターは出さない（ツキミの頭上のメーターで見せる）。

## 5. 背景の絵（tools/bgart.py）

- 各面4パレット（0 団子、1 床、2 景色、3 HUD）、16×16 の属性、団子のマスは背景色のみ（団子は BG タイル）。団子のマスにかかる絵は欠けるので、大きな絵は団子のない場所に置く。
- 4面 城：藍色の夕空（背景色 $01）、中央に黒い天守と灯る窓、下に沈む赤い夕日（縞）、細い雲の帯。3面 工房：赤茶の板壁に黒の点線の麻の葉、提灯。
- `python3 tools/bgart.py <面>` で /tmp/bgN.png に試し描き（ボーナス面は bg5b.png にクッションのへこみ例）。
