# ともしびギャラリー（puzzle/gallery/）仕様

URL: https://core-calmdust.github.io/aicoding/puzzle/gallery/ ／ 2026-12-11 公開。大百科のパズル枠に単独で置く新作（ほしぞらパッチワーク・ゼロイチならべ・サムクロスと同じポータル型）。カテゴリはパズル、タグ `daily puzzles variants netrank mobile`。2D専用。

## 名前
- 「ともしびギャラリー」。美術館（Light Up）として知られるパズルを、夜の美術館の床をあかりで照らす見た目にした。
- 各言語：en Lamplight Gallery／zh 灯火画廊／zh-TW 燈火畫廊／ko 등불 갤러리／es Galería de faroles／fr Galerie aux lanternes／pt Galeria de lampiões／de Laternengalerie／ru Галерея фонарей／tr Fener Galerisi／id Galeri Lentera／hi लालटेन गैलरी／ar معرض الفوانيس。
- 大百科の色 `#d9822b`（あかりの琥珀色）。トップの key `glr`。保存キー `aicoding-gallery`（本編・変わり種）・`aicoding-gallery-daily`・`aicoding-gallery-rules`・`aicoding-gallery-rules-seen`。

## ルール（engine.js、DOMなし・node と共用）
- n×n の盤。床（`.`）と壁（`x`、数字つきの壁 `0`〜`4`）。床にあかりを置く。あかりの光は縦横に壁まで届く。すべての床を照らす。あかりどうしは照らし合わない。数字の壁は上下左右のあかりの数。
- 変わり種：台座（`p`、あかりを置けない・照らす必要がある・光は通る）・8方向の数字（`n8:1`、数字がななめも含むまわり8マスを数える）・鏡（`/` `\`、光を直角に曲げる。照らす必要はない）・タイムアタック・ごちゃまぜ（台座と鏡）。
- 形式：`{ n, b: 盤の文字列（行ごと）, n8?, tm?（★3の目標）, tl?（制限時間）, d?（難しさ）, q?（面白さ）, kk?（使う手筋の最大） }`。
- 操作：タップで 空→あかり→×→空（設定で ×先）、ドラッグで × を引く（× から始めると消す）、右クリック・長押しであかり。照らされた床が暖かい色に変わり、光が一マスずつ広がる。数字はぴったりで灰色、多すぎると赤。

## ソルバー・手筋・ヒント
- 論理ソルバー `solveLogic`。手筋は5段：**うめる**（f：照らされた床・数字がそろった壁のまわりは×、ちょうどの数字のまわりはあかり）・**ひとつだけ**（n：その床を照らせるのが一か所だけ）・**かげ**（l：置くと照らせない床が出る・数字が足りなくなる所は×）・**くらべる**（c：数字のまわりの置き方をすべてくらべる）・**もしも**（t：仮に置いて矛盾）。
- 解の数 `countSolutions`。tools/test.js が全問の一意性と、手筋だけで解けることを検査する。
- ヒント：間違ったあかりがあれば赤く光らせる。なければ次の一手を理由の文で示す。手持ちは最初5、5面クリアごとに+1、今日の問題の初クリアで+1、最大99。
- 難しさ D・面白さ q は tools/quality.js。面白さの足切りは tools/fun.js（70点）。LEVEL 1 の最初の5面（教える面）は対象外。

## ステージ（stages.json、tools/gen-stages.js）
- 20 LEVEL × 80 STAGE ＝ 1600。入門 a（L1〜4、5×5〜7×7）・初級 b（L5〜8、7×7〜9×9）・中級 c（L9〜12、9×9〜10×10）・上級 d（L13〜16、10×10〜11×11、もしも入り）・達人 e（L17〜20、11×11〜12×12）。
- LEVEL ごとに200の候補から、解が一つ・その LEVEL の手筋で解ける・要る手筋を使うものを選び、D の幅に散らして80面。
- 盤の部屋（床と壁の色）は10面ごとに 樫・胡桃・大理石・ばら・青緑・夜 と変わる（board.js SC_ORDER）。

## 変わり種（variants.json、tools/gen-variants.js）
- 5ルール × 80問 ＝ 400問：台座・8方向の数字・鏡・タイムアタック・ごちゃまぜ。ルールごとに4段階で大きく・難しくなる。各ルールの最初に、そのルールだけを教える小さな盤（app.js VTUT）。

## 日替わり（daily.json・daily-var.json）
- やさしい・ふつう・むずかしいの3段 × 366日（tools/gen-daily.js）。2026-12-13 から、ふつう・むずかしいの一部の日が変わり種の日になる（engine.js DVAR_PLAN、shared/dailyvar.js）。
- 全国ランキング・☆の合計は online.js（Firebase、`gallery` の節。☆の上限 6000）。**`sudoku/database.rules.json` の gallery の節はユーザーが Firebase に公開する。**

## ルールコース（rules.js）
- 遊び方2ページと手筋5ページ（うめる・ひとつだけ・かげ・くらべる・もしも）。盤はスマホでカード幅いっぱい。

## 大百科
- shared/atlas.js（GAMES・統計・名前の同期）、shared/atlas-account.js（同期の合わせ方）、shared/axbook.js（帯の模様・ログインのスタンプ・色）、atlas/gamelist-i18n.js、atlas/i18n.js（about・hist）、atlas/stamps.js（asia）、Historia（atlas/historia/<lang>/gallery.json・s/gallery.json、盤の種類 `gallery`、案内役 musowl）。
- 大百科の 3D アート（images/atlas/gallery.webp・p-gallery.webp）と簡易3D盤（table3d.js）は WebGL のブラウザで描く必要があり、まだない。ないあいだはトップのアイコン（images/icons/gallery.svg）が使われる。
