# ほたるのよる（puzzle/hotaru/）仕様

URL: https://core-calmdust.github.io/aicoding/puzzle/hotaru/ ／ 2026-12-20 ALPHA で公開。大百科のパズル枠の新作（ともしびギャラリー・ほしぞらパッチワークと同じポータル型）。カテゴリはパズル、タグ `daily puzzles variants netrank mobile`。2D専用（大百科の3Dアイコンと簡易3D盤はある）。

## 名前
- 「ほたるのよる」。ライツアウト型のパズルを、夜の野原の葉にとまったほたるを眠らせる見た目にした。
- 各言語：en Firefly Night／zh 萤火之夜／zh-TW 螢火之夜／ko 반딧불이의 밤／es Noche de luciérnagas／fr Nuit des lucioles／pt Noite de vaga-lumes／de Glühwürmchennacht／ru Ночь светлячков／tr Ateş Böceği Gecesi／id Malam Kunang-Kunang／hi जुगनुओं की रात／ar ليلة اليراعات。
- 大百科の色 `#b8c43a`。トップの key `htr`。保存キー `aicoding-hotaru`（本編・変わり種）・`aicoding-hotaru-daily`・`aicoding-hotaru-rules`・`aicoding-hotaru-rules-seen`。

## ルール（engine.js、DOMなし・node と共用）
- n×n の野原。葉をタップすると、その葉と上下左右の葉のほたるが入れかわる（光る↔眠る）。全部眠らせればクリア。
- 変わり種：池（`x`、押せない・入れかわらない）・ななめ（`k:'x'`、×の形に入れかわる）・3色（`q:3`、眠る→光る→金色→眠る）・タイムアタック・ごちゃまぜ（池＋3色）。
- 形式：`{ n, b: 盤の文字列（'0' 眠る・'1' 光る・'2' 金色・'x' 池）, k?, q?, m: 最短の手数, tl?, kk?: 要る手筋 }`。
- 解は GF(2)/GF(3) の掃き出し法。核（解の自由度）を全部ためして最短の手数 m を出す。
- ★：ヒントを使った＝★1、最短より多い手数＝★2、最短の手数＝★3。手数は「n / ★★★ m手」のチップで出す。

## 手筋・ヒント
- 手筋4段：**じゅうじ**（f：そろって光る十字の真ん中）・**かさなり**（d：重なった十字）・**おいかけ**（c：上の段の光の真下を押して段ごとに消す。どの向きからでも）・**さかのぼり**（t：最後の段の残り方から上の段の押し所を決める）。
- ヒント：次に押す葉を光らせ、理由の文を出す。2回押すと元に戻る葉は「×2」。

## ステージ（stages.json、tools/gen.js）
- 20 LEVEL × 80 STAGE ＝ 1600（3×3〜9×9）。LEVEL 1 の最初の5面は教える面で、そのあとは盤と最短の手数が LEVEL ごとに上がる（LEVEL 2 で5×5・3〜5手、LEVEL 10 で7×7・9〜13手、LEVEL 20 で9×9・24手〜）。景色は10面ごとに 小川・田んぼ・竹林・月夜・あじさい・夜明け（board.js SC_ORDER）。
- 変わり種 5ルール × 80問 ＝ 400問（variants.json）。各ルールの最初に、そのルールだけを教える小さな盤（app.js VTUT）。
- 日替わり：やさしい・ふつう・むずかしい × 366日（daily.json）。2026-12-21 から一部の日が変わり種（engine.js DVAR_PLAN、daily-var.json）。
- 検査：`node puzzle/hotaru/tools/test.js`（解けること・最短の手数・重複なし・手筋・14言語）。

## ルールコース（rules.js）
- 遊び方2ページと手筋4ページ。盤はスマホでカード幅近く。**解説は短く**（2026-12-20 ユーザー：スマホで解説が長いページは盤が小さくなる）：手筋ページの本文は i18n の `rule.X.r`（短い文）。長い説明 `rule.X.l` は遊ぶ画面の手筋カード用。

## 大百科
- shared/atlas.js（GAMES・統計・名前の同期、alpha）、shared/atlas-account.js、shared/axbook.js（帯の模様・ログインのスタンプ・色）、atlas/gamelist-i18n.js、atlas/i18n.js（about・hist）、atlas/stamps.js（americas）、atlas/app.js（R3・PROP_ART）。
- Historia：atlas/historia/<lang>/hotaru.json・s/hotaru.json、盤の種類 `hotaru`（タップごとに十字の光が入れかわって消える、historia.css の `.ff`）、案内役 dragonfly。
- 3D：icons3d.js `hotaru`（3×3の野原、十字に光るほたる、浮かぶ大きなほたる）・PIECES `hotaru`（ほたる）・table3d.js MODELS `hotaru`（5×5、約5千三角形）。画像 images/atlas/hotaru.webp・p-hotaru.webp は headless-gl（three 0.162 + atlas/vendor/three-compat.js）で描いて atlas/tools/icon-post.py。
- 一覧の SS atlas/shots/hotaru.webp は盤だけ（board.js thumb）。トップの画像 images/hotaru.webp・アイコン images/icons/hotaru.svg は別。
- ランキング：online.js（Firebase、`hotaru` の節）。**`puzzle/sudoku/database.rules.json` の hotaru の節はユーザーが Firebase に公開する。**
