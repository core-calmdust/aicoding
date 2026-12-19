# もりのキャンプ場（puzzle/camp/）仕様

URL: https://core-calmdust.github.io/aicoding/puzzle/camp/ ／ 2026-12-20 に **ALPHA** で公開。大百科のパズル枠に単独で置く新作（ほしぞらパッチワーク・ともしびギャラリーと同じポータル型。puzzle/quilt/ を土台に作った）。カテゴリはパズル、タグ `daily puzzles variants netrank mobile`。2D専用。

## 名前
- 「もりのキャンプ場」。テンツ（Tents、1980年代末にオランダで生まれたとされる）として知られるパズルを、手描き風の草原に木とテントを並べる見た目にした。
- 各言語：en Forest Campsite／zh 森林露营地／zh-TW 森林露營地／ko 숲속 캠핑장／es Campamento del bosque／fr Camping de la forêt／pt Acampamento da floresta／de Waldcampingplatz／ru Лесной кемпинг／tr Orman Kampı／id Perkemahan Hutan／hi जंगल का कैंप／ar مخيّم الغابة。
- 大百科の色 `#4e8a3a`（森の緑）。トップの key `cmp`。保存キー `aicoding-camp`（本編・変わり種）・`aicoding-camp-daily`・`aicoding-camp-rules`・`aicoding-camp-rules-seen`。

## ルール（engine.js、DOMなし・node と共用）
- n×n の盤に木（`T`）が置いてある。どの木にも、上下左右のとなりにテントを1つずつ張る（木とテントは1対1で組める）。行・列の外の数はその行・列のテントの数。テントどうしは、ななめも含めて接してはいけない。
- 変わり種：かくれた数（行・列の数がいくつか `?`）・たき火（`0`〜`8`、まわり8マスのテントの数）・道しるべ（`> v < ^`、矢印の先にテントが1つ以上ある）・ななめOK（`dg:1`、テントが角で接してもよい）・タイムアタック。
- 形式：`{ n, b: 盤の文字列（行ごと、'.' 草地 'T' 木 '0'〜'8' たき火 '>v<^' 道しるべ）, rc, cc: 行・列の数（36進1文字、'.' はかくれた数）, dg?, tm?（★3の目標）, tl?（制限時間）, d?（難しさ）, q?（面白さ）, kk?（使う手筋の最大）, kind? }`。
- 操作：タップで 空→テント→×→空（設定で ×先）、ドラッグで × を引く（× から始めると消す）、右クリック・長押しでテント。数はぴったりで灰色、多すぎると赤。クリアすると、テントから組んだ木まで点線の小道が引かれ、ホタルが飛ぶ。

## ソルバー・手筋・ヒント
- 論理ソルバー `solveLogic`。どの木のとなりでもないマスは最初から×として扱う。手筋は5段：**うめる**（f：テントのとなりと、数がそろった行・列は×、残りのマスがちょうどならテント）・**ならび**（n：列のすき間に入るテントの数で決める）・**となり**（l：張ると木のとなりが全部ふさがる・数が足りなくなるマスは×）・**ペア**（c：木とテントを1対1で組めなくなるマスを除く。二部マッチングの判定）・**もしも**（t：仮に張って矛盾を探す）。
- 解の数 `countSolutions`（行ごとのビットマスク探索＋最後に木との組み合わせを確かめる）。tools/test.js が全問の一意性と、手筋だけで解けることを検査する。
- ヒント：間違ったテントがあれば赤く光らせる。なければ次の一手を理由の文で示す（ペアの手筋では関わる木も光らせる）。手持ちは最初5、5面クリアごとに+1、今日の問題の初クリアで+1、最大99。
- 難しさ D・面白さ q は tools/quality.js。面白さの足切りは tools/fun.js（70点、2026-12-20 時点で全3322問が合格）。LEVEL 1 の最初の5面（教える面）は対象外。

## ステージ（stages.json、tools/gen-stages.js）
- 20 LEVEL × 80 STAGE ＝ 1600。入門 a（5×5〜7×7）・初級 b（7×7〜9×9）・中級 c（9×9〜10×10）・上級 d（10×10〜12×12、もしも入り）・達人 e（12×12）。
- LEVEL ごとに候補を作り、解が一つ・その LEVEL の手筋で解ける・要る手筋を使うものを選び、D の幅に散らして80面。木の配置は まばら・ふつう・こみあう の3種を混ぜる。
- 盤の景色は10面ごとに 春の原っぱ・夏の湖畔・紅葉の森・夕焼け・雪の森・星空の夜 と変わる（board.js SC_ORDER）。夜はテントに明かりがともる。

## 変わり種（variants.json、tools/gen-variants.js）
- 5ルール × 80問 ＝ 400問：かくれた数・たき火・道しるべ・ななめOK・タイムアタック。ルールごとに4段階で大きく・難しくなる。各ルールの最初に、そのルールだけを教える小さな盤（app.js VTUT）。

## 日替わり（daily.json・daily-var.json）
- やさしい（6×6）・ふつう（8×8）・むずかしい（10×10）の3段 × 366日（tools/gen-daily.js）。2026-12-20 から、ふつう・むずかしいの一部の日が変わり種の日になる（engine.js DVAR_PLAN、shared/dailyvar.js）。
- 全国ランキング・☆の合計は online.js（Firebase、`camp` の節。☆の上限 6000）。**`puzzle/sudoku/database.rules.json` の camp の節はユーザーが Firebase に公開する。**

## ルールコース（rules.js）
- 遊び方2ページと手筋5ページ（うめる・ならび・となり・ペア・もしも）。盤はスマホでカード幅いっぱい（RuleBoard.cell）。

## 大百科
- shared/atlas.js（GAMES・統計・名前の同期、alpha）、shared/atlas-account.js（同期の合わせ方）、shared/axbook.js（帯の模様・ログインのスタンプ・色）、atlas/gamelist-i18n.js、atlas/i18n.js（about・hist）、atlas/stamps.js（europe）、atlas/gamelist.js（SHOTS、atlas/shots/camp.webp は盤だけ）、トップ index.html（images/camp.webp・images/icons/camp.svg）、shared/gamedir.js・404.html、workers/atlas-share の PAGES。
- 大百科の 3D アート：images/atlas/camp.webp・p-camp.webp（atlas/icons3d.js の camp、草原の3×3と降りてくる青いテント）。簡易3D盤は atlas/table3d.js の camp（6×6の草原と丸太の柵）。描き方：`npm i @sparticuz/chromium puppeteer-core` を /tmp に入れ、リポジトリを `python3 -m http.server` で配って atlas/tools/icons.html?id=camp&s=1280（コマは &kind=piece）を開き window.SHOT を保存、atlas/tools/icon-post.py で320×320に。Historia（物語ページ）はまだない。
- 画像の作り直し：/tmp に @napi-rs/canvas を入れ、board.js の `thumb` を node で描いて images/camp.webp（1200×900、題字つき）と atlas/shots/camp.webp（520×390、盤だけ）を作った。
