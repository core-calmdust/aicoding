# CLAUDE.md

## 最重要：返答は必ず日本語

- ユーザーへの返事（途中経過・作業報告・最後のまとめ・質問）は**例外なくすべて日本語**で書く。英語で返さない。

## 仕様書（最初に読む）

- 仕様書の正本は `claude/` フォルダ。作業の前に `git pull` して最新版を読む。
  - まず `claude/handoff-common-rules.md`（全体像）、次に作業に関係する `claude/<game>-spec.md` などの仕様書。
  - 優先順位：ユーザーの最新の指示 ＞ `claude/game-conventions-addendum.md` ＞ `claude/game-conventions.md` ＞ 各 spec。
  - 仕様書のないゲーム（将棋・チェス・リバーシ等）は、各フォルダの `MODEL_CARD.md`・`README.md` などのコードが実質の仕様。
- 仕様が決まったり変わったりしたら、該当の spec（共通ルールは addendum）を同じPRで更新する。新しいゲームは `claude/<game>-spec.md` を作る。
- 複数のアカウントで作業している。addendum は全員が触るので、更新したら早めにマージする。
- リポジトリは公開。未発表の企画など秘密にしたいことは仕様書に書かない。

## 作業の進め方

- 変更が終わったら、作業ブランチにコミット・プッシュし、main 向けの PR を作成して main にマージまで行う（ユーザーへの確認は不要）。
- マージ済みの PR のブランチに追加作業をする場合は、最新の main からブランチを作り直してから作業する。
- `atlas/` の JS/CSS を変更したら、`atlas/index.html` の該当 `<script src="...?v=N">` のバージョン番号を上げる（上げないとブラウザのキャッシュで古いファイルが読まれる）。ゲームごとの models/・games/・rules/ と ludo・carrom・crokinole・hockey のエンジンは `atlas/lazy.js` から読み込むので、そちらの `?v=` を上げる。博物館の読み物・描かれたゲーム・偶然の道具の文（`atlas/museum/read-i18n.js`・`paint-i18n.js`・`chance-i18n.js`）を変えたら `node tools/museum-read-split.js` を実行し、`atlas/museum.js` の `READ_I18N_V`・`PAINT_I18N_V`・`CHANCE_I18N_V` を上げる（言語ごとのファイル atlas/museum/read-i18n/・paint-i18n/・chance-i18n/ を作り直す。博物館はこちらを読む。読み物は read-i18n/<lang>.js が一覧用の索引、read-i18n/<lang>/<id>.js が物語ごとの本文で、物語を開いたときに読む）。`atlas/i18n.js` を変えたら、`atlas/index.html` の `FULL = 'i18n.js?v=N'` と `i18n/v.js?v=N` を上げてから `node tools/i18n-split.js` を実行する（言語ごとのファイル atlas/i18n/ を作り直す。忘れても全言語の i18n.js が読まれるだけで表示は正しい）。
- 比較的大きめな更新（新作追加・正式版・AIの強化・新モード・新機能など）は、同じPRで大百科の更新情報 NEW（`shared/atlas-updates.js`）に14言語で1行足す（書き方は同ファイル先頭のコメント、`node tools/news-check.js` で検査、`?v=` を上げる）。軽微なバグ修正・見た目の微調整・開発用の道具は載せない（ユーザー指示 2026-12-08、今後すべての更新で）。
  - 追加の基準（ユーザー指示 2026-12-09）：3D対応ゲームの盤は、盤を複数追加した時だけ載せる（1つの盤の作り直し・飾りの追加などの軽微な更新は載せない）。ホーム（トップ、`tab:home`）は随時更新するので、よほどの機能を追加した時以外は載せない。博物館（`tab:museum`）はコンテンツを追加した時のみ載せる（絞り込み等の機能・見た目の変更は載せない）。
- 新しいゲームはカテゴリフォルダ（`board/`・`puzzle/`・`card/`・`deduction/`・`arcade/`・`lab/`）の下に作り、`README.md` の「Folder index」に1つ足す。既存タイトルを移すときは `node tools/move-game.js <old> <category>/<name>` を使う（詳細は addendum「カテゴリフォルダ」）。
- `arcade/wyrm/` を変更したら、`arcade/wyrm/index.html` の `const BUILD = N` を1上げる（タイトル画面右下とPキー表示に出る更新番号。不具合の確認用）。
