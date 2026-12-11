# サムクロス（puzzle/sumcross/）仕様

URL: https://core-calmdust.github.io/aicoding/puzzle/sumcross/ ／ 2026-12-11 ALPHA 公開。大百科のパズル枠に単独で置く新作（橋をかけろ・さんすうクロスと同じ扱い）。カテゴリはパズル、タグ `daily puzzles variants netrank mobile`。

## 名前
- 「カックロ」はニコリの名前なので使わない（ユーザー指示）。日本語は **サムクロス**、英語 **Sum Cross**。各言語：zh 加总十字／zh-TW 加總十字／ko 합계 크로스／es Sumas cruzadas／pt Soma Cruzada／de Summenkreuz／hi जोड़ क्रॉस、ほかは Sum Cross。
- 大百科の色 `#d0543d`（赤えんぴつ）。ゲーム内の画面はミントの盤（board.js SCENES）。

## ルール（engine.js、DOMなし・node と共用）
- 白マスに 1〜9。黒マスの斜線の右上の数＝右へ続く白マスの合計、左下の数＝下へ続く白マスの合計。ひとつの列（ラン）に同じ数字は入らない。
- 形式 `{ w, h, a（'#' 黒、'1'〜'9' 答え、行ごと）, x?（積のラン）, e?（偶数マス）, iq?（不等号）, qh?（? のラン）, p?, tm（★3の目標、0.1秒）, d（難しさ）, q（面白さ）, k（手筋の最大）, tl?（タイムアタックの秒）, kind（盤の形） }`。ランは横（上の行から）→たて（左の列から）の順に番号。
- 変わり種（variants.json、各70問＝5段×14）：x かけ算（ヒントが積）、e 偶数マス（印は偶数、ほかは奇数）、n 不等号、q はてな（いくつかのヒントが ?）、mix まぜこぜ（× の付いたヒントだけ積）、time タイムアタック（tl＝モデル時間×1.8、30秒以上）。

## ソルバー・手筋・ヒント
- 論理ソルバー `solveLogic` はマスの候補（ビット）を狭める。人の手筋を5段：
  1. **のこり1マス**（f）：ランの空きが1マス → 合計から決まる。
  2. **ひとつだけの組**（u）：その長さと合計で数字の組が1通り（例 2マスで3＝1+2、3マスで24＝7+8+9）。長さ2以上の120組のうち34組。
  3. **入る数のはば**（r）：ほかのマスの最小・最大から入れる数の幅を絞る。
  4. **組み合わせ**（k）：たて・よこの組の候補の共通部分。
  5. **もしも**（t）：1マスに仮置きして矛盾を見る（浅い背理）。
- 解はひとつ（`countSolutions`）を保証。テストは別の単純なバックトラック解法でも1解を確認。
- 難しさ D は手筋の重み付き、面白さ q（上限100。大きい盤では100に張りつくが、プールは生成済みなのでそのまま）。

## 問題数
- ステージ 20 LEVEL × 80（1600）、`tools/gen-stages.js`（プール生成 → `--merge`。足りないレベルは `--level L --part n` で追い生成）。5面ずつのブロックで5面目が少し難しい。
- 変わり種 6 × 70（420）、`tools/gen-variants.js`。
- 今日の問題：やさしい 6×6／ふつう 8×8／むずかしい 9×10 を日付から生成（`daily`）。2026-12-12 から変わり種の日を混ぜる（`DVAR_PLAN`、盤は `daily-var.json`、`tools/gen-daily-var.js`、各32問）。
  - 端末によって盤が変わらないこと：生成の乱数は並べ替えの比較関数の中で引かない（比較の回数はブラウザ次第。2026-12-11 に `nudge` の sort がこれで、同じ日でもPCとスマホで、温まったChromeでは呼ぶたびに盤が変わっていた）。Chrome（JITあり・なし）と node で同じ盤になることを確かめてから変える。
- 合計 2020問＋毎日の問題。

## UI
- 入力：マスを選んで下の数字パッド（1〜9・けす）。メモ切替、元に戻す、ヒント。数独の入力と同じ流れ。キーボードは数字・矢印・Backspace。
- ルール講座 `rules.js`（`window.SumRules`）：組み立て → 2方向 → 手筋5つ（各ページで盤と数字パッド、デモは指が動いて入力）→ まとめ。
- 保存 `localStorage['aicoding-sumcross']`（st: 'L-S' → { s, t }、vst: '<rule>-<n>'）、今日の問題 `aicoding-sumcross-daily`、講座 `aicoding-sumcross-rules(-seen)`。ランキングは `puzzle/sudoku/database.rules.json` の `sumcross`（橋をかけろと同じ形）。

## テスト
- `node puzzle/sumcross/tools/test.js`（`--fast` で今日の問題を20日分に）：全問 1解・論理で解ける・手筋の上限、レベルのグループの難しさ、変わり種ごとの条件、講座の盤、14言語のキー。
- `node puzzle/sumcross/tools/layout.js`：PC・スマホの盤とクリア画面（ブラウザが必要）。

## ほかの登録先
- トップ `index.html`（GAMES・JSON-LD・14言語の説明 `smx.*`）、`shared/atlas.js`（GAMES・記録・名前）、`shared/atlas-account.js`（マージ）、`shared/atlas-updates.js`、`atlas/i18n.js`（about・hist）、`atlas/gamelist(-i18n).js`、ヒストリア（`atlas/historia/*/sumcross.json`、`historia.js` の `sumx` 盤）、`tools/pzthumb.js`（`puzzle/sumcross/tools/thumb.html`）。

## 2026-12-11 大百科のアイコン・ランキング
- ユーザー「大百科の方のアイコンはルールが決まっているのでそちらに合わせて変更 / calm〜のTOPの方は今のでOK」：大百科のアイコンは他のゲームと同じ台座つきの3D盤（atlas/icons3d.js の ICONS.sumcross：ヒントのマス3つ・白マスに赤えんぴつの数字、最後のマスの5が浮く）。images/atlas/sumcross.webp は atlas/tools/icons.html で描いて icon-post.py で整える。CALMDUST トップのアイコン（images/icons/sumcross.svg）はそのまま。
- ユーザー「大百科の方のゲーム一覧SSはゲーム盤面オンリーで良いです（CALMDUSTトップとは違うSS）」：atlas/shots/sumcross.webp は盤面だけ。トップの images/sumcross.webp はタイトルカード（tools/thumb.html）。
- ランキングは共通部品 AxBook.rank（表彰台つき2ペイン）。実績・図鑑・スタンプ帳の模様とスタンプは shared/axbook.js の sumcross（ヒントのマスと白マス）。
- 2026-12-11 描画：リモートのブラウザには WebGL がなく icons.html が描けない（`?dbg=1` で「Error creating WebGL context」）。ヘッドレス Chrome（`--use-gl=swiftshader`、`?s=1920`）で描いた PNG を icon-post.py で 320×320 に。ヒントの数字は 150px（104px では小さくて読めなかった）。大百科の一覧SSは本番の今日の問題（ふつう）を数マス解いた盤だけを切り出して 520×390。
