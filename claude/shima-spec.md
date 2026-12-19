# なみまのしまじま（puzzle/shima/）仕様

URL: https://core-calmdust.github.io/aicoding/puzzle/shima/ ／ 2026-12-20 ALPHA 公開。大百科のパズル枠に単独で置く新作（パールめぐり・もりのキャンプ場と同じ扱い・同じポータル構成。雛形は puzzle/quilt）。

## 名前
- 日本語は **「なみまのしまじま」**（波間の島々）。数字の大きさの島を残して海を塗るパズル（海外では Nurikabe として知られる形）を、手描きの海図に置き換えたもの。
- 各言語：en Islands Between Waves／zh 波间群岛／zh-TW 波間群島／ko 물결 사이 섬들／es Islas entre olas／fr Îles entre les vagues／pt Ilhas entre as ondas／de Inseln zwischen den Wellen／ru Острова среди волн／tr Dalgalar Arasında Adalar／id Pulau di Antara Ombak／hi लहरों के बीच टापू／ar جزر بين الأمواج。
- 大百科の色 `#2f7f9a`（うみ）。トップのキー `shm`。保存キー `aicoding-shima`（本編・変わり種）・`aicoding-shima-daily`・`aicoding-shima-rules`・`aicoding-shima-rules-seen`。

## ルール（engine.js、DOMなし・node と共用）
- 数字のマスはそれぞれ1つの島で、島の広さ（たて・よこにつながる陸のマス数）はその数字。島には数字がちょうど1つ。島どうしはたて・よこで接しない。
- 海（塗るマス）はひと続きにつながり、2×2 のかたまりを作らない。
- 盤の形式：`{ n, c: [[マス, 数字(0 = ？)]], rc?: しかくいしま, hn?: はなれじま, tm, tl?, d, q, kk, kind }`。答え（solve）は海のマスが 1。
- 操作：タップで 空→海→・→空（設定「タップで先に・」で 空→・→海）。ドラッグで最初のマスと同じ印を続けて塗る（消すドラッグも）。右クリック・長押しで・。できあがった島のまわりは自動で・（設定）。

## ソルバー・手筋・ヒント
- 論理で解く `solveLogic`（手筋を5段に分ける）：**きほん**（k：できた島のまわりは海・2つの数字にはさまれたマスは海・出口が1つの島や海はそこへのびる）・**いけ**（p：2×2 の残り1マスは陸）・**とどかない**（u：どの島からも届かないマスは海）・**かたち**（r：島のあり得る形をすべて調べ、どの形でも同じになるマスを決める）・**もしも**（t：仮に置いて矛盾を見る）。論理だけで全マスが決まる盤だけを出す（＝答えは1つ。`countSolutions` でも確認）。
- ヒント：今の盤から次に決まるマスを1つ光らせ、理由を1行で示す（`hint`、理由は g.hint.*）。まちがったマスがあればそれを示す。

## 星
- ★1 クリア、★2 ヒントなし、★3 ヒントなしで目標時間 `tm` 以内。

## ステージ（stages.json、tools/gen-stages.js）
- 20 LEVEL × 80 STAGE ＝ 1600。入門 a（L1〜4、6×6・7×7）・初級 b（L5〜8、8×8・9×9）・中級 c（L9〜12、9×9・10×10）・上級 d（L13〜16、10×10・11×11）・達人 e（L17〜20、12×12）。
- L1 はきほん中心、上の段ほどかたち・もしもが要る盤。各 LEVEL の候補から q が足切り以上のものを選び、D の幅に散らして80面（`--reselect`・`--merge`）。

## 変わり種（variants.json、tools/gen-variants.js）
- 5ルール × 80問 ＝ 400問：ハテナのしま（数字が？の島：広さは自分で決める）・しかくいしま（島はどれも長方形）・はなれじま（島どうしはななめにも接しない）・タイムアタック（tl 秒）・まぜこぜ（はなれ＋ハテナ）。ルールごとに4段階。各ルールの最初に小さな盤で試せる（app.js VTUT）。

## 日替わり（daily.json・daily-var.json）
- やさしい（6×6）・ふつう（8×8）・むずかしい（10×10）× 366日。2026-12-20 から一部の日が変わり種の日（engine `DVAR_PLAN`：ふつう ハテナ・しかく・はなれ、むずかしい ＋まぜこぜ）。
- 全国ランキング・☆の合計は online.js（Firebase、`shima` の節）。**`puzzle/sudoku/database.rules.json` の shima の節はユーザーが Firebase に公開する。**
- データは engine.js の生成器（GEN_V）に依存する。engine.js の生成部分を変えたら全データを作り直す。

## ルールコース（rules.js）
- はじめに・海をぬる・海はひとつながり・手筋5つ（きほん・いけ・とどかない・かたち・もしも）・おわり。どの盤も解けて、手筋のページはその手筋が要る盤。説明は1〜2文に短くし、例の盤はスマホでカード幅いっぱい（2026-12-20 ユーザー「解説を簡略化するなどして対応を」）。

## 見た目（board.js）
- 手描きの海図：紙の陸、水彩の海（岸の帯・波の巻き・泡）、数字は砂の島。島ができると緑に、大きい島にはヤシの木。2×2 の海は赤い点線の輪。クリアで波が盤をなでる。
- 6つの場面：ラグーン・朝もや・さんご・深い海・夕なぎ・夜の海。

## 検査（tools）
- `node tools/test.js`（`--quick`）：全問が論理で解けて答えが1つ・ルールコースの盤・VTUT・言葉。`node tools/fun.js`：面白さの下限。

## 大百科
- 3Dアイコン：atlas/icons3d.js `ICONS.shima`（3×3 の海図、数字3の島とヤシ、降りてくる1の島）と `PIECES.shima`、ショーケース：atlas/table3d.js `MODELS.shima`（6×6 の解けた海図、予備の島と羅針盤）。images/atlas/shima.webp・p-shima.webp は atlas/tools/icons.html で作る（未作成：WebGL が要る）。
- 一覧の SS は atlas/shots/shima.webp（盤だけ）。トップのアイコン・SS は images/icons/shima.svg・images/shima.webp。
