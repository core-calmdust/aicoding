# BITBOX CONSOLE（arcade/retro/）仕様

BITBOX ARCADE のゲームを家庭用ゲーム機の本物の ROM にした「コンソール版」の置き場。ALPHA（トップでは開発室）。
プレーヤー（エミュレータ・タッチパッド・セーブ）は `app.js`、入口のページはポータル（`portal.js`・`portal.css`）。

## ポータル（2026-12-12 こあ「ポータル化。カセットとボックスを本物っぽくデザインして展示、プレー、DLできるスタイル。FC / NES・MD / GEN 表記でタブ。将来的に検索、ソートも。デザインをカッコよく」「ネオジオ＝AES / MVS」）
- 入口は「棚」：ソフトごとに外箱（CSS の3D、6面）とカセット（SVG）を並べる。棚の幅に入るだけ並べ、段ごとに光る棚板。下に機種の札と題名。
- 機種タブ：すべて／FC / NES／MD / GEN／AES / MVS（表記はどの言語でも同じ）。数は本数。ソフトのない機種は「COMING SOON」の空き枠。選んだタブは `retro-tab` に保存。
- 箱を押すとショーケース（重なり）：箱をドラッグ／スワイプ・←→で回せる（表・裏のボタン）、カセット、説明（`d_<series>`）、▶あそぶ・ROMをダウンロード、仕様の表、アーケード版へのリンク、同じシリーズのほかの機種。履歴に1項目積み、ブラウザの戻る・✕・背景・Esc で閉じる（650ms の予備つき）。`#<id>` で直接開ける。
- ▶で遊んで戻ると、遊んだソフトにフォーカスが戻る（sessionStorage `retro-last`）。
- 検索・並び替え（新しい順・タイトル順・機種順）は作ってあり、ソフトが `TOOLS_MIN`（8）本以上になると自動で出る（`?tools=1` で常に出る）。検索は全言語の題名・読み・機種名・ジャンル・tags を見る。

## データ（`games.js`。一覧はすべてここから描く）
- `RETRO_SYSTEMS`：機種（タブの順）。`tab`・`bits`（箱の 8-BIT 等）・`color`・`box`（箱の寸法、機種どうしの大きさの比はこのまま）・`cart`（カセットの形 fc / md / aes）・`emu`（サイトにエミュレータがあるか。false の機種は▶を出さない）。
- `RETRO_GAMES`：ROM ごと。`series`（機種違いの同じゲームで共通）・`title`・`sortKey`・`genre`（i18n の `g_<genre>`）・`players`・`released`・`code`（型番 BBC-F001 等）・`mbit`・`box`（表の絵・ロゴ ja/en・ラベルの切り出し位置 y）・`cart`（樹脂の色）・`shots`（箱の裏）・`arcade`・`tags`。プレーヤー用の `rom`・`file`・`spec`・`pad`・`small`・`padFace`。
- 新しい機種：`RETRO_SYSTEMS` に1行＋`portal.css` の `.s-<id>`（箱の帯）、i18n に `<id>Sys`、カセットの形が新しければ `portal.js` の `cartSVG`。新しいソフト：`RETRO_GAMES` に1行＋箱の絵。

## パッケージのデザイン
- 実在のゲーム機メーカーのロゴ・商標・箱の意匠はまねない。サイト独自の「BITBOX CONSOLE SERIES」：FC / NES＝黒帯に赤い 8-BIT の札、MD / GEN＝黒鉛色の帯にクロームの 16-BIT と青い流線＋銀の枠、AES / MVS＝黒と金の 24-BIT。背は機種色の頭に BITBOX のキューブ、ロゴ、ビット数。裏は画面写真・説明・特徴・バーコード・型番。
- 表の絵は筐体の印刷物の絵（`bitbox/games/<id>/cab/art.js`）から描き起こす：`tools/retro-boxart.html`（機種ごとに構図を変える。上の約3割はロゴの場所）→ `node tools/retro-boxart.js [名前]` で `arcade/retro/images/box/*.webp`（表 960×1280、ロゴは ja と latin の2枚、透明）。絵を変えたら games.js の `?v=` を上げる。
- カセットのラベルは表の絵の一部（`box.y` を中心にラベルの形で切り出す）＋ロゴ。
