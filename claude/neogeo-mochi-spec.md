# ぺったんたん！ NEOGEO版ROM（neogeo/mochi/）仕様

BITBOX ARCADE の「ぺったんたん！ / PETTANTAN! – Dango Collector」の NEOGEO（AES）版。中身（ゲームの処理）は
メガドライブ版（megadrive/mochi、`claude/megadrive-mochi-spec.md`）と同じ C をそのまま使い、絵・音・画面の出し方を
NEOGEO 用に作り直したもの。成果物は `neogeo/mochi/pettantan.neo`（NeoSD 形式の .neo、リポジトリに置く）。

## 0. 方針（2026-12-12 こあ「逆にぺったんたんをNEOGEOにしてください」）

- まず動く版、品質はメガドラ版以上。BITBOX CONSOLE（arcade/retro/）の AES / MVS 枠に載せる（`?g=pettantan-ng`）。
- SNK の BIOS など配布できないものは一切使わない・置かない。BIOS は ngdevkit の nullbios（LGPL-3.0）、エミュは Geolith
  （BSD-3）。出典・ライセンスは `arcade/retro/ng/README.md` と `arcade/retro/ng/licenses/`。
- 開発中は `games.js` の `dev: true` で棚に出さない（`?dev=1` で出る、`?g=pettantan-ng` は直接開ける）。公開するときに
  `dev` を外して NEW に載せる。
- メガドラ版のファイルは共有の部分（game.c・phys.c・stages.c・leaves.c・tools/music.js）以外は触らない。共有部分を
  直したらメガドラ版も作り直す。

## 1. 構成とビルド

- `sh neogeo/mochi/build.sh`（apt：gcc-m68k-linux-gnu、sdcc、python3、node、git、autoconf）。`tools/ngdk.sh` が ngdevkit を
  固定 commit（6962480b）で取ってきて、Ubuntu の gcc・sdcc で C ランタイム（crt0・リンクスクリプト・libngdevkit）と
  nullbios を作る（`tools/m68k-neogeo-elf-gcc` は名前合わせのシム）。
- ゲームの処理はメガドラ版の `src/game.c`・`src/phys.c`・`data/stages.c`・`data/leaves.c` を build/md/ に写してそのまま
  コンパイルする（NEOGEO 側の md.h・spr.h・gfx.h が先に見つかるように）。gcc のフラグはメガドラ版と同じ
  （`-mstrict-align -fno-store-merging -fdisable-rtl-combine`、理由はメガドラ版 spec §1）。
- 絵：`node tools/ngart.js`（ngart2.js・ngart3.js・ngimg.js・ngout.js）が、メガドラ版の `tools/mdart.js`（ブラウザ版の
  描画を偽の canvas で動かす）でブラウザ版の絵を取り出し、C ROM（スプライト）・S ROM（fix）・`data/gfx.c` を書く。
  絵を変えたときだけ流す（gfx.c はコミット物）。
- .neo は `tools/neo.py`（P はバイトスワップ、C は C1/C2 を1バイトずつ交互）。P 1MB・S 128KB・M1 128KB・V 64KB・
  C 3MB（背景アニメで 2→3MB）、計 34.5Mbit（箱の表記 35MBIT）。
- 試験ビルド：`STAGETEST=周*10+面`（19＝ボーナス面）、`NODIE=1`、`SONGTEST=n`（曲だけ）、`SFXTEST=1`（効果音を順に）、
  `SOLO=c`（音の1パートだけ）、`PERF=1`（処理の時間を `tm_acc`・`vb_lines`・`ml_lines` に）、`OUT=path`。
- `tools/run.js`：サイトのコア（arcade/retro/ng/ngcore.wasm＋nullbios）を node で回す（画像・WAV）。

## 2. 画面

- NEOGEO 320×224。ブラウザ版 320×240 からの詰め方はメガドラ版と同じ。
- 背景（面の絵）はスプライト 1〜20 の1層（16px の列×20、14タイル）。団子・点滅する床・ベルトコンベアは
  別タイルとして焼き込み、`set_var` が変わったセルだけ V ブランクで書き換える（`bg_cell`）。団子の揺れは 256 の表で、
  状態が変わった団子だけ書く。
- 動くもの（キャラ・効果・文字・巻物・物語の場面）はスプライト 21〜380。1コマ＝16px の列の集まり（NG_FRAME/NG_COL）。
  先に描いたものが手前（スプライト番号が大きい方から割り当てる）。1ラインに96枚の上限に収まるように列を作る。
- HUD は fix 層（常に最前面、2行）。
- スプライトの登録（`spr_frame`・`spr_tile`）と V ブランクの転送（`spr_put`）は `src/spra.s` の手書き asm。gcc の出す
  コードはこの3〜4倍かかった。転送は、前のフレームと同じ中身のスプライトはタイル（SCB1）を書かず、位置（SCB3/4）だけ。
  鏡像・切り抜きは C（`spr_frame_slow`）。
  転送は手前の列から（タイル→SCB3→SCB4 を列ごとに1回で）。V ブランクに収まらなかった時に遅れて書かれるのが
  奥のもの（背景の合成など前のフレームとほぼ同じもの）になり、画面上端の乱れが出ない。
- `tools/ngout.js` は中身が同じ列の NG_ENT を共有する（p.bin 640→436KB、転送のタイル比較も同じポインタで済む）。
- `spr_pad(n)`：空の列でスプライト数を n まで埋める。画面ごとに手前の部品の数が変わっても、奥の大きな絵の
  スプライト番号が動かない（動くとタイルを全部書き直すことになり V ブランクがあふれる）。

## 2.1 幕間の画面（2026-12-12、メガドラ版 #6188 → アーケード版 #6152 のデザイン）

- CLEAR（巻物＋CLEAR!＋串団子＋王の判）、CONTINUE（看板＋数字＋線香＋絵馬 YES/NO）、GAME OVER（三段の雲＋
  赤い札＋THE DEBT REMAINS…）、THE END（月夜の餅つき＋巻物＋判）。メガドラ版と同じ時刻・同じ位置。処理は `src/between.c`。
- 絵は `tools/ngart4.js`（ngart3 から呼ぶ）がブラウザの描画（bitbox/js/stagecard.js・game.js）を時刻ごとに描いて切り出す。
  - 暗くなる背景＋巻物の紙（CLEAR）・看板（CONTINUE）・暗さ＋雲の帯（GAME OVER）は時刻ごとの1枚の合成（20列）。
  - GAME OVER の雲の玉は帯の行を消したコマ。真ん中の段はメガドラ版と同じく 18px 下（1ラインの枚数のため）。
  - THE END の夜空は背景層（スプライト 1〜20）の7枚を 16 フレームごとに切り替える（星のまたたき）。
- 1ライン最大（背景20込み）：CLEAR 77、CONTINUE 58、GAME OVER 72、THE END 67。V ブランク 33〜49 ライン
  （GAME OVER の札が落ちる t 20〜34 は 78 まで。手前から転送するので見た目は崩れない）。
- `ngart.js` は canvas の createPattern を FCtx に足す（stagecard.js の K.dim が使う）。

## 2.2 背景のアニメ（2026-12-12、こあ2「余裕があるなら竹が揺れるみたいな背景アニメーション」）

- 揺れる景色（ブラウザ版 bitbox/games/mochi/scenery.js #6199：竹林3層・2面の桜の枝・3面の提灯・4面の吹流し・ボーナスのすすき）
  は背景層のタイルに焼き込む。`tools/ngart.js` が scenery.js をそのまま読み、900フレーム（突風の周期）を4フレームごとの
  225コマで描いて、各セルの違う絵だけを別タイルにする（風のゆっくりした波は 710→900、270→300 フレームなど 900 の約数の周期に
  直して継ぎ目なく回す）。チュートリアルの部屋は従来の静止画。
  - 実行時（draw.c `sw_*`）：S.frame/4 のコマが変わったら、前のコマから変わったセルだけを書く。団子などの変数のないセルは
    ROM の（アドレス, タイル, 属性）の表を V ブランクがそのまま書く（`bg_direct`）。団子・点滅床・コンベアと重なるセルは
    `sw[t]` を変数の一番遅い桁として `lv_ent` で組む。面の開始ではコマ0から今のコマまでを先に当てて背景を作る。
  - 1コマで書き換えるセル：1面 最大 69（直接）＋18、ボーナス 26、3面 11＋3。C ROM は 3MB（21473 タイル、1MB 単位で詰める）。
- 小さな動き（ブラウザ版 drawAmbient）は `src/amb.c`・`tools/ngart5.js`：星のまたたき（周期は 256/512 に丸める）、落ち葉・
  花びら・埃・火の粉（経路 256 段の表、埃 8・火の粉 10 はブラウザの 12・16 より少なく）、蛍、波のきらめき、カラス、流れ星、
  突風でちぎれる葉。半透明は使えないので、ブラウザの透明度が半分以上になる所を自分の色で出す。霧の帯・灯りの光の輪・湯気は無し。
  - 1タイルのスプライトを表に直接書く（spr_tile の呼び出しより速い）。HUD の下（y<16）には出さない。
  - 68000 では1つ約1ライン。フレームの処理が V ブランク（0x1F0）の 20 ライン前を過ぎていたら残りを省く（`late`）。
- 3000フレームの乱打（NODIE）で遅れたフレーム：1面 0、2面 0、3面 7（背景アニメなしで 4）、4面 2、5面 1、ボーナス 5（なしでも 5）。
  試験：`AMBTEST=1` で小さな動きなし。

## 3. 音（YM2610）

- Z80 のドライバは SDCC の C（`z80/snd.c`・`z80/crt0.s`）。曲・効果音のデータはメガドラ版と同じ `megadrive/mochi/tools/music.js`
  から `tools/ngmusic.js` が作る（M1：ドライバと固定データ 0x0000-0x7FFF、曲は 0x8000 からの 16KB バンク）。
- パートの割り当て：FM 4ch＝主旋律・伴奏・ベース・VRC6 パート2（メガドラ版と同じ FM 音色と時間で変わる音色の動き）、
  ADPCM-B＝ノコギリ（1周期 64 サンプルのループを音程で delta-N を変えて鳴らす）、ADPCM-A＝ドラム（ブラウザ版の
  キットを 18.5kHz で作り直したもの）とハット・シンバル、SSG＝ハーモニー・きらきら・VRC6 パート1、効果音は SSG。
- 68000 からは1バイトのコマンド（0x10+n 曲、0x20 止める、0x21/0x22 ポーズ、0x23/0x24 HURRY、0x40+n 効果音）。
- 音量は各パートを1つずつ鳴らしてメガドラ版（サイトのコア）と比べて合わせる：`sh tools/balance.sh <曲> <パート…>`
  （`tools/mdrun.js`）、`tools/ngmusic.js` の `MIX`。曲の書き出しは `sh tools/render.sh <曲> <秒> out.wav [SOLO]`。
- 拍（2026-12-12 こあ「音程が高くなったり、テンポがぐちゃぐちゃ」）：タイマーA（926 FM サンプル＝16.67ms）の
  **割り込み**（crt0.s の 0x38）が `tick_pend` を数え、メインループがその数だけ `tick_all()` を回す。旗のポーリングでは
  1ティックが2周期を超えると拍が消えていた。割り込みは 0x27 を書くので、ドライバの書き込みが選んだ番地（`y_port`・
  `y_addr`）を戻してから帰る。
- 処理の速さ：SDCC の C のままでは1ティックがタイマーに間に合わず毎秒約47ティック（テンポが遅く揺れる）だった。
  全パート毎ティックの `frame()`・`stream()` は IX でボイスを指す手書き asm（オフセットは `VOICE_OFS` で検査）、
  音程→オクターブは表（`OCT12`・`SEM16`、ngmusic.js が作る）。いまは中央値約712／926 FM サンプル、音色の読み込みが
  重なるティックで最大約2900（次のティックにずれ込むが、割り込みで数えているので拍は失われない）。
- 検証のしかた：YM への書き込みの順番を記録するコア（Geolith の z80 の out をフックした試験用ビルド）で、旧ドライバと
  書き込みの列が一致すること（旧は同じ時間で列の前半までしか進まない）。`SNDPROF=1` ビルドはティックの始めと終わりに
  レジスタ 0x0E へ 30・9 を書くので、その間隔でティックの長さを測る。ティック数・空き回数は `prof_ticks`・`prof_idle`。

## 4. 操作

- A＝ジャンプ、B＝うちわ、C＝ジャンプ、D＝うちわ、START＝スタート・ポーズ（`src/ngsys.c` pad_read がメガドラ版の
  ボタンに読み替える）。メニューは A / START で決定、ネーム入力は A で次・B で戻る。
- サイト（arcade/retro/）のキー：A＝Z・A・Space、B＝X・S、C＝C・D、D＝V・F、START＝Enter、SELECT＝Shift。
  パッドは games.js の `padFace`（下・右＝ジャンプ、左・上と RB/RT＝うちわ）。

## 5. セーブ

- メモリーカード（2KB、$800000 の奇数番地）の $600 から（BIOS の目録の場所を避ける）。中身はメガドラ版のバッテリー
  RAM と同じ（BEST 10 ×3、遊んだ回数、チュートリアル、名前、モード、言語）。書くときだけカードの鍵を開ける。
- 検算は `sum` の欄の手前まで（以前は欄そのもの＝構造体の詰め物込みで数えていて、電源を入れ直すと記録が消えた。
  メガドラ版も同じだったので同時に直した、2026-12-12）。
- サイトはカードを `retro-sram-pettantan-ng` に保存する（ng.js の getSram/setSram）。

## 6. 重さ（2026-12-12）

- 3000フレームの乱打（うちわ・ジャンプ・移動、NODIE）で遅れたフレーム：1面 2、2面 2、3面 5、4面 2、5面 2、
  ボーナス 2、2周目1面 5（どれも面の開始の読み込みを含む）。V ブランクの処理は平均 11〜22 ライン。
- asm 化の前は 3面 約220、5面 約100 遅れていた。測り方は PERF ビルドで `vb_lines`・`ml_lines`・`tm_acc`
  （draw.c・game.c の `TM(i, …)` の区間ごとのライン数）を読む。
