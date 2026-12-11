# ビットパネル（puzzle/zeroone/、旧名ゼロイチならべ）仕様

2026-12-11 ユーザー「同系統のパズル…1、2、3はバイナリパズルとして0と1を置くスタイルに」「いずれもスマートなUIで」「ルールの変わり種も用意できるのであればしっかりと、問題数は2000問くらいを目安に」。
オリジナル作品（`original: true`）、ALPHA で公開。ページの骨組みは 橋をかけろ（puzzle/hashi/）と同じ（ホーム・LEVEL×STAGE・変わり種・今日の3問・ランキング・実績・図鑑・ガチャ・シェア）。

## 名前
- 日本語「ビットパネル」、英語 "Bit Panel"（2026-12-11 ユーザー「ビットパネルでOK」で「ゼロイチならべ／Zero One」から改名）。14 言語の名前は shared/atlas.js の GAMES、ゲーム内は puzzle/zeroone/tools/i18n-src.js の title（と tt.master・lv の名前入りの行）、ルールコースの intro は rules.js、トップは index.html の JSON-LD と zo.title、きせかえの説明は shared/chars/i18n.js の sk.note。
  - フォルダ `puzzle/zeroone/`・保存キー `aicoding-zeroone*`・ランキングのキー・GAMES の id `zeroone` は改名しても変えない（データが消えないように）。
- Takuzu・Binairo・0h h1 などの商標名は使わない。マスには白黒ではなく **0 と 1 の数字** を置く。

## ルール（engine.js、DOMなし・node と共用）
- 各マスに 0 か 1。① 同じ数字は縦にも横にも 3 つ並ばない ② どの行・どの列も 0 と 1 が同じ数 ③ 同じ並びの行（列）は 2 つない。
- 盤は 4x4〜10x14（偶数×偶数）。packed：`{w,h,p:'01.'の文字列, m?, bx?, rg?, d, q, k, tm, tl, kind}`。
- 変わり種のしるし：`m`＝辺の「＝」「×」（隣どうし同じ／ちがう）、`bx`＝[bw,bh] のブロック（各ブロックも 0 と 1 が同数）、`rg`＝いびつブロック（文字で領域を表す）、`tl`＝制限時間（秒）。

## ソルバー・手筋・ヒント
- 手筋は 5 つ（コード 'pclut'）：1 ならび（p）・2 かず（c）・3 れつ（l）・4 ちがう（u）・5 もしも（t、仮置きして矛盾）。
- `metrics` が手筋の深さから難しさ D と品質 q を出す。ステージは q ≥ 70（多くは 80 台）、答えが一つであることを `countSolutions` で確かめる。
- ヒント：まちがったマスがあればそれを赤く光らせる。なければ次の一手（置く数字を薄く）と、その根拠のマスを光らせ、手筋名のひとことを出す（`g.hint.<x|p|c|l|u|t|m|b>`）。
- ヒントは手持ち制（初期 5、報酬で増える）。今日の問題は手持ちを使わず +15 秒。

## ステージ（stages.json、tools/gen-stages.js）
- 36 LEVEL × 50 STAGE ＝ 1800 問（LEVEL 1 は 4x4 の練習 5 問＋45 問）。6 LEVEL ずつのグループで使う手筋と盤が広がる：
  - a（1–6）p・4x4〜8x8／b（7–12）pcl・6x6〜10x12／c（13–18）pclu／d（19–24）pclut・8x8〜10x12／e（25–30）pclut・〜10x14／f（31–36）pclut・10x10〜10x14
- LEVEL の中は D がゆるやかに上がる。前の LEVEL と同じ問題は入れない（`--level` で作り直すときも前の LEVEL を読んで重複を除く）。
- ★：ヒントを使った ★1、ヒントなしで目安時間（`tm`、10 分の 1 秒）を過ぎた・時間切れがあった ★2、ヒントなしで目安時間以内 ★3。

## 変わり種（variants.json、tools/gen-variants.js）
- 5 種 × 40 問 ＝ 200 問：＝×しるし（eq）・ブロック（bx）・いびつブロック（rg）・タイムアタック（time）・＝×とブロック（mix）。
- 各ルールの初回は、ひとこと説明と小さなお試し盤（`VTUT`、本物の盤とエンジンで判定）。

## 今日の問題
- かんたん 6x6・ふつう 8x8・むずかしい 10x10 を日付から生成（`daily`、`GEN_V` を変えると以後の日だけ変わる）。
- 変わり種の日（shared/dailyvar.js の方式）：ふつう・むずかしいは週のいくつかの日にルールつき。問題は daily-var.json（tools/gen-daily-var.js）。`DVAR_PLAN` は 2026-12-12 から ふつう eq/bx/rg、むずかしい eq/bx/rg/mix。
- ランキングは初回クリアのみ登録（online.js、まいにち数独の Firebase を共用、パス `puzzle/zeroone/s`・`puzzle/zeroone/d/<日付>/<段>`）。sudoku/database.rules.json に zeroone の枠を追加（コンソールでの公開はユーザーの作業）。

## 盤（board.js）と操作
- タップで 空→0→1→空。ドラッグで同じ数字を続けて置ける。ペン切替ボタン（ツールバー先頭、`#cPen`）：「切替」（0→1→空）・「0」・「1」・「けす」。
- キーボード：矢印でカーソル、0 / 1 で置く、Space・Backspace・Delete で消す、Z 戻す、P ペン切替、H ヒント、R やり直し。
- 3 つ並び・数の超過・同じ並びの行列・＝×の違反は赤で知らせる。行・列がそろうと光る。
- 盤の見た目（2026-12-11 作り直し、同日ユーザー「もっとデジタルっぽい方がいい」で木の枠からデジタルなパネルに）：シーンの色を深く沈めた暗いパネル（ベゼル）の中に一段低い画面（細い走査線とガラスのつや）。空きマスは暗い四角に細い縁、与えられた数字は光るタイル（暗い字）、置いた数字は色の枠のタイルに光る字。0/1 の光の色はシーンごと（`NEON`）。行・列のランプはベゼルの右と下のレール（`GUT`）に埋めたLEDで、そろうと緑・違反で赤に光る。ベゼル・レール・影まで含めた大きさで中央に置く（以前はランプが盤の外に出て、余白が右下に寄っていた）。サムネイルも同じパネル。
- 色：0 はミント（#23786a の字）、1 はコーラル（#c05a33）。ページのテーマは デジタル（2026-12-11 ユーザー「盤だけじゃなくてカラーテーマとかも」で明るいミントから変更、`data-theme=night`）：濃紺の地にうすい方眼と光る 0/1 タイル、暗いカード、濃いティールのバー、光るティールのボタン（字は濃色）、光るコーラルの第2色（app.js skinVars、きせかえの色相に追従）。プレイ画面・ホームのお手本・ルールコースの地は各シーンの濃い色（board.js SCENES[k].dk）。theme-color #10141d。スマホのマスは 35〜40px を目安。

## 画面・報酬・保存
- 橋をかけろと同じ：ホーム（つづきから・今日の3問・カレンダー・今日のランキング）、LEVEL×STAGE、変わり種タブ、ルールコース（rules.js）、実績・図鑑・ガチャ（2 ペイン）、結果のシェア（ShareCard、絵は images/atlas/zeroone.webp）。
- 保存：localStorage `aicoding-zeroone`（アカウント同期、shared/atlas-account.js の mergeHito）、今日の問題 `aicoding-zeroone-daily`、ルールコース `aicoding-zeroone-rules`。
- 14 言語（i18n.js は tools/build-i18n.js で i18n-src.js から作る）。

## ポータル・トップページ
- トップ index.html のゲーム定義（`key:'zo'`、`alpha:true`、`isNew:true`）と説明文、JSON-LD。
- shared/atlas.js GAMES・READ、atlas/gamelist.js SHOTS、atlas/gamelist-i18n.js、atlas/i18n.js の about/hist、atlas/stamps.js（ヨーロッパ）、atlas/app.js の R3・PROP_ART、workers/atlas-share の PAGES、shared/axbook.js のモチーフ。
- 絵：images/icons/zeroone.svg（手描き SVG）、images/zeroone.webp（1200×900 タイトルカード）、atlas/shots/zeroone.webp（520×390）、images/atlas/zeroone.webp（320×320）、images/atlas/p-zeroone.webp（200×200）。最初の版は PIL で描いた仮の絵。2026-12-11 改名とデジタルな見た目に合わせて、タイトルカードと一覧の絵は本番のホームのデモ盤（ミントの 6x6）を撮って作り直した（暗い画面・ビット/パネルの2行・BIT PANEL）。
- 大百科の 3D 盤（atlas/table3d.js MODELS.zeroone）とアイコン（atlas/icons3d.js ICONS.zeroone、台座 0x283b3e）も 2026-12-11 にデジタルなパネルに合わせた：暗い枠・ガラスの画面・光る 0/1 のタイル・行と列の緑の LED。約 4,800 三角形。
- ヒストリア（2026-12-11）：`atlas/historia/s/zeroone.json`（地図：北京・パリ・コーク・マレーヒル・ベルギー〔ブリュッセルの位置〕、盤の図）と 14 言語の本文 `atlas/historia/<lang>/zeroone.json`。図は historia.js の `zeroone` 型（`p`＝与えられた数字の行〔'.' は空き〕、`f`＝順に置かれる `[x,y,d]`、`m`＝`[x,y,'r'|'d','='|'x']` の＝×）。盤は答えが一つの 6x6。案内役は `av/buriki-1`。

## 道具（puzzle/zeroone/tools/）
- `node puzzle/zeroone/tools/test.js [--fast]`：ステージ・変わり種・今日の問題の答えが一つか、品質、難しさの並び、重複、i18n のキーを調べる。
- `gen-stages.js [--level N]`・`gen-variants.js`・`gen-daily-var.js`・`quality.js`・`build-i18n.js`。
- ブラウザの確認は tools/smoke.mjs（CI）：ステージ・今日の問題・変わり種を PC とスマホの大きさで開き、答えを置いてクリアのカードが出ること。
