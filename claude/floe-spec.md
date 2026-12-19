# ペンギンすべり（puzzle/floe/）仕様

URL: https://core-calmdust.github.io/aicoding/puzzle/floe/ ／ 2026-12-20 に **ALPHA** で公開。大百科のパズル枠に置く**オリジナル**の押しパズル（荷物を押すパズルに、止まるまですべる氷の床を合わせたもの。ほしぞらパッチワーク puzzle/quilt/ と同じポータル型で、それを土台に作った）。カテゴリはパズル、タグ `original daily puzzles variants netrank mobile`。2D専用。

## 名前
- 「ペンギンすべり」。各言語：en Penguin Glide／zh 企鹅滑滑／zh-TW 企鵝滑滑／ko 펭귄 미끄럼／es Pingüino patinador／fr La glissade du manchot／pt Pinguim deslizante／de Pinguin-Rutschpartie／ru Пингвин на льду／tr Kaygan Penguen／id Pinguin Meluncur／hi फिसलता पेंगुइन／ar البطريق المنزلق。
- 大百科の色 `#3f9ccb`（氷の青）。トップの key `flo`。保存キー `aicoding-floe`（本編・変わり種、st/vst に { s, t, m }）・`aicoding-floe-daily`・`aicoding-floe-rules`・`aicoding-floe-rules-seen`。
- 既存の押すパズル・すべるパズルとは別物（だつごくスライダーはブロックを引き抜くスライド、BITBOX の PENGUIN SLIDER はアクション）。

## ルール（engine.js、DOMなし・node と共用）
- n×n の凍った池。ふちは壁。マス：`.` 氷・`#` 岩・`o` 穴・`O` 深い穴（荷物2つでふさがる）・`,` 雪・`B` 魚の木箱・`H` 石のブロック・`P` ペンギン。
- ペンギンは1マスずつ歩く（歩く分は数えない。穴・岩・荷物は通れない）。となりの荷物を押すと、荷物は岩・ほかの荷物・ふちにぶつかるまで氷をすべり、途中に穴があれば落ちてふさぐ（ふさいだ穴は床になり、歩ける）。ペンギンは押した場所に残る。
- 穴をぜんぶふさげばクリア（荷物は余ってもよい）。数えるのは押した回数。★3＝ヒントなしで最短手数（J.o、全探索の答え）以内、★2＝ヒントなし、★1＝ヒントあり。今日の問題のランキングはタイム（ヒント1回 +15秒）。
- 変わり種：ゆき（`,` に入った荷物はそこで止まる）・おもい石（`H` は1マスずつしか動かない）・ふかい穴（`O`）・ペンギンもすべる（`ps:1`、ペンギンも止まるまで進む）・タイムアタック（`tl` 秒）。
- 形式：`{ n, b: 盤の文字列（行ごと）, o: 最短手数, d: 難しさ, q: 面白さ, kk: その盤の考え方（p すべる・s とめる・o じゅんばん・t もどれない）, ps?, v?（snow|stone|deep）, tl? }`。
- 操作：荷物をタップ→押せる向きに矢印（止まる場所の影つき）→矢印をタップでペンギンが回りこんで押す。荷物のドラッグでも押せる。氷のスワイプ・矢印キー/WASD で1歩、荷物に向かってなら押す。戻す（1押しずつ、Backspace・U・Ctrl+Z）・やり直し（R）・ヒント（H）。押したあと解けなくなったら（全探索で確かめる）知らせて「戻す」を光らせる。設定に「すばやく動く」「1タップで押す」。

## ソルバー・ヒント・面白さ
- `solve`：状態 [ペンギンの歩ける範囲の代表マス, 穴の残り, 荷物の位置] の幅優先探索（最短の押し回数）。`hint`：最短の道の次の一押し（ふさげない状態なら「戻して」）。
- `metrics`：状態全体のグラフから、行き止まりの割合、まちがえやすい押し（わな）、荷物どうしで止める回数、ふさいだ穴を渡る回数、最短の道の数などで面白さ q（0〜100）と難しさ D を出す。面白さの足切りは tools/fun.js（70点）。LEVEL 1 の最初の5面（教える面）は対象外。
- tools/test.js が全問のクリアできること・最短手数が合っていること・答えのリプレイ・ルールの有無・ルールコースとお試し盤を検査する。

## ステージ（stages.json、tools/gen.js）
- 20 LEVEL × 80 STAGE ＝ 1600。入門 a（5×5〜6×6）・初級 b（6×6〜8×8）・中級 c（7×7〜8×8）・上級 d（8×8）・達人 e（9×9）。最短手数は 3手前後から24手まで。
- `node puzzle/floe/tools/gen.js pool <stages|variants|daily|dvar> --jobs 4` で候補を作り（ワーカースレッド、/tmp/floe-gen に追記、止めても続きから）、`node puzzle/floe/tools/gen.js build` で選ぶ。候補は乱数の池から焼きなましで「最短手数をねらいの幅に → 面白さを上げる」と育てる。
- 盤の景色は10面ごとに 昼の池・ミントの朝・夜明け・雪の日・夕暮れ・オーロラ と変わる（board.js SC_ORDER）。

## 変わり種（variants.json）
- 5ルール × 80問 ＝ 400問（4段階で大きく・難しく）。各ルールの最初に、そのルールだけを試す小さな盤（app.js VTUT）。

## 日替わり（daily.json・daily-var.json）
- やさしい（6×6）・ふつう（7×7）・むずかしい（8×8）の3段 × 366日。2026-12-20 から、ふつう・むずかしいの一部の日が変わり種の日になる（engine.js DVAR_PLAN、shared/dailyvar.js）。
- 全国ランキング・★の合計は online.js（Firebase、`floe` の節。★の上限 6000）。**`puzzle/sudoku/database.rules.json` の floe の節はユーザーが Firebase に公開する。**

## ルールコース（rules.js）
- 遊び方1ページ（押す）と考え方4ページ（すべる・とめる・じゅんばん・もどれない）。お手本のあと自分で解く。スマホでも盤がカード幅近くになるよう、コースの解説はゲーム内より短い文（i18n の rule.*.r）。

## 大百科
- shared/atlas.js（GAMES・統計・名前の同期、original・alpha）、shared/atlas-account.js（同期の合わせ方）、shared/axbook.js（帯の模様・ログインのスタンプ・色）、atlas/gamelist-i18n.js、atlas/i18n.js（about・hist）、atlas/stamps.js（asia）、atlas/gamelist.js（SHOTS、atlas/shots/floe.webp は盤だけ）、トップ index.html（images/floe.webp・images/icons/floe.svg）、404.html・shared/gamedir.js・workers/atlas-share。更新情報は同じ日の新作パズルのまとめカード（#puzzle）。
- 大百科の 3D アート：atlas/icons3d.js の floe（雪の土手の氷3×3・岩・ふさいだ穴・開いた穴・木箱・赤いマフラーのペンギン、台座は PLINTH の木）を描いた images/atlas/floe.webp（icon-post.py で 320×320）と p-floe.webp（ペンギン、200×200）。簡易3D盤は atlas/table3d.js の floe（6×6の池）。atlas/app.js の R3・PROP_ART に floe。Historia はまだない。
- 画像の作り直し：/tmp に @napi-rs/canvas と sharp を入れ、board.js の `thumb` を node で描いて images/floe.webp（1200×900、題字は M PLUS Rounded 1c）と atlas/shots/floe.webp（520×390、盤だけ）を作った。
