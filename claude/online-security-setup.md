# オンライン対戦の改ざん対策：設定手順

対象は世界のボドゲ大全のオンライン対戦ゲーム、まいにち数独・すぴーど数独・さめが〜めのランキング、共通アカウントです。

## 0.0 Firebase プロジェクトの統合（2026-11-16）：ルールの貼り替えとプロジェクトの削除

無料の Spark プランはプロジェクトの作成数に上限があるため、オンライン対戦のゲームを系統ごとにまとめました（1つのDBに4ゲームまで。
ルールの上限 256KB に対し1ゲーム約45KB）。同じDBのゲームは自分の節（`<node>/`）の下だけを使い、データは混ざりません。
**移したゲームのレート・戦績は 1500 からやり直し**です（Firebase の UID がプロジェクトごとに違うため）。

| 統合先のプロジェクト | ルートのゲーム | 節に入るゲーム | 貼り付けるルール |
|---|---|---|---|
| `shogi-multiplay` | 将棋 | チェス `board/chess/`・シャンチー `board/xiangqi/`・チャンギ `board/janggi/` | `board/shogi/database.rules.json` |
| `reversi-multiplay` | リバーシ | 囲碁 `board/go/`・五目並べ `board/gomoku/`・ヘックス `board/hex/`・モグラたたきリバーシ `board/molereversi/`（2026-12-16、5つめ。MAX_OF で95%まで。リアルタイム `rt`。公開までは「準備中」） | `board/reversi/database.rules.json` |
| `checkers-multiplay` | チェッカー | ウゴルキ `board/ugolki/`・ファノロナ `board/fanorona/`・アルケルケ `alq/` | `board/checkers/database.rules.json` |
| `tafl-multiplay`（表示名 **Tafl-Agon-Group**、2026-11-19 改名。プロジェクトIDは変わらない） | タフル | アゴン `board/agon/`・ラトルンクロルム `board/latrunculi/`・狐とガチョウ `board/foxgeese/`（2026-11-19 追加、もとのプロジェクトはないので公開までは「準備中」。これで満員） | `board/tafl/database.rules.json` |
| `backgammon-multi` | バックギャモン | ウル `board/ur/`・セネト `board/senet/`・カーリングリバーシ `board/icereversi/`（2026-12-09、パトリの枠を使用） | `board/backgammon/database.rules.json` |
| `ninemens-multiplay` | モリス | マンカラ `board/mancala/`・コネクトフォー `board/connect4/`・ドット＆ボックス `board/dots/` | `board/morris/database.rules.json` |
| `konane-multiplay` | コナネ | アマゾンズ `board/amazons/`（2026-11-16 追加。もとのプロジェクトはないので、公開までは「準備中」）・ルドー・パチーシ `board/ludo/`（2026-11-16 追加、同じく公開までは「準備中」）・アルティメット三目並べ `board/uttt/`（2026-12-09 追加、5本目＝secrules の MAX_OF。公開までは「準備中」） | `board/konane/database.rules.json` |
| `connect4-multiplay`（表示名 **Flick-Action-Group**、2026-11-17 改名。プロジェクトIDは変わらない。おはじき系。旧コネクトフォーのプロジェクトを再利用、2026-11-16） | （なし） | キャロム `board/carrom/`・クロキノール `board/crokinole/`・フチボウ `board/botao/`（2026-11-17、ルール公開済み）・ドミノ `card/domino/`（2026-12-01 追加、公開までは「準備中」。これで満員） | `shared/flick.database.rules.json` |

**手順**
1. 上の7プロジェクトで「Realtime Database → ルール」に表のファイルの中身を全部貼って公開する（ルートのゲームの部分は今までと同じ）。
   konane-multiplay はアマゾンズとルドー・パチーシのオンライン（新規）のため。貼るまでは両方のオンラインが「準備中」と表示されます（ほかは何も変わりません）。
2. それだけで切り替わります。公開前は、各ゲームが `<node>secv` を読めないことを検出して**元のプロジェクトで今までどおり動きます**
   （`shared/onlinesec.js` の `rehome()`、元の設定は各 `firebase-config.js` の `FIREBASE_CONFIG_PREV`）。公開後は次に開いたときから統合先を使います。
3. 数日たって古いキャッシュがなくなったら、各 `firebase-config.js` の `_PREV` の部分を消し、古いプロジェクト
   （`chess-multiplay` `xiangqi-multiplay` `go-multiplay` `renju-multiplay` `hex-multiplay` `ugolki-multiplay` `fanorona-multi`
   `ur-multiplay` `senet-multiplay` `mankara-multiplay` `dot-and-box-multiplay`）を削除できます。
   **`agon-multiplay` は削除しない**（2026-11-18 から表示名「Janka-Database」として雀華 `card/mahjong/` 専用。ルールは `card/mahjong/database.rules.json`）。
   **`connect4-multiplay` は削除しない**（おはじき系のデータベースとして使い続ける。下の「おはじき系」）。
   削除したプロジェクトの ID は30日間再利用できません。
- 統合先の Authentication・承認済みドメイン・App Check はそのまま使えます（追加の設定は不要）。
- 注意：同時接続 100（Spark）はプロジェクト単位なので、同じプロジェクトのゲームの合計になります。足りなくなったら Blaze（従量課金）にすると
  1DB あたり 20万になり、1プロジェクトに複数のDBも持てます。
- 新作のオンラインは専用プロジェクトを作らず、系統の近いプロジェクトに入れる（`secrules.py` の `host=('<ルートのゲーム>', '<node>')` と
  `firebase-config.js` の `window.FIREBASE_ROOT = '<node>/'`）。1つのDBは4ゲームまで（`secrules.py` が超えると止まる）。
- **おはじき系（`connect4-multiplay`＝表示名 Flick-Action-Group、2026-11-16）**：キャロム・クロキノール・フチボウのオンライン（大百科の3D卓、`atlas/online3d.js`）。ルートにゲームのない
  データベース（`secrules.py` の `HOSTS = {'flick': 'shared/flick.database.rules.json'}`。各ゲームは `host=('flick', '<node>')`）。
  手順（**モリスの系統＝`ninemens-multiplay` のルールを公開して、コネクトフォーが移ったあとに**）：
  1. `connect4-multiplay` の「Realtime Database → データ」でルートの︙から**データを全部削除**する（旧コネクトフォーのレート・対局。コネクトフォーは ninemens-multiplay の `board/connect4/` で 1500 からやり直し済み）。
  2. 「ルール」に `shared/flick.database.rules.json` の中身を全部貼って公開する（`https://raw.githubusercontent.com/core-calmdust/aicoding/main/shared/flick.database.rules.json`）。
  3. （任意）プロジェクトの表示名を「flick-multiplay」などに変える（projectId は変わらないので設定ファイルはそのまま）。Authentication（匿名・Google）、承認済みドメイン、App Check のキーは今のままでよい。
  - 公開前は各ゲームのカードで「オンライン（準備中）」と出て選べない（前のプロジェクトがないので `rehome()` の戻り先はなく、節 `<node>secv` が読めないことで判定）。公開後は次に開いたときから使える。
- 配線の確認：`node shared/tools/roottest.js`（全ゲームを「公開後」「公開前」「通信不可」の3状態で読み込み、使うプロジェクトと全パスが節の下かを調べる）。

## 0.0.3 フリックリンクス（golf）のオンライン（2026-12-04）：konane-multiplay のルールの貼り替え
- おはじき系DB（connect4-multiplay）はルールの大きさが上限に近いため、golf は `konane-multiplay` の `board/golf/` に置く（`board/golf/firebase-config.js`）。
- `konane-multiplay` の「Realtime Database → ルール」に `board/konane/database.rules.json` の中身を全部貼って公開する
  （`https://raw.githubusercontent.com/core-calmdust/aicoding/main/konane/database.rules.json`）。
  既存のゲームの部分は今までと同じで、`golf` の節が増えただけ。公開するまでフリックリンクスのオンラインは「準備中」（ほかは何も変わらない）。
- 追加の設定（Authentication・承認済みドメイン・App Check）は不要（同じプロジェクト）。

## 0.0.2 ドミノのオンライン（2026-12-01）：connect4-multiplay（Flick-Action-Group）のルールの貼り替え
- `connect4-multiplay`（表示名 Flick-Action-Group）の「Realtime Database → ルール」に `shared/flick.database.rules.json` の中身を全部貼って公開する
  （`https://raw.githubusercontent.com/core-calmdust/aicoding/main/shared/flick.database.rules.json`）。
  キャロム・クロキノール・フチボウの部分は今までと同じで、`domino` の節が増えただけ。公開するまでドミノのオンラインは「準備中」（ほかは何も変わらない）。
- 追加の設定（Authentication・承認済みドメイン・App Check）は不要（同じプロジェクト）。
- ドミノは手牌を隠すため、暗号化した山・鍵などの長いメッセージを `domino/xs/<対局ID>/<番号>` に置く（1件 24,000 文字まで・書き込みは1回だけ・
  読めるのはその対局の2人だけ）。手順と方式は `claude/domino-spec.md`「オンライン対戦」。

## 0.0.1 ラトルンクロルム・狐とガチョウのオンライン（2026-11-19）：tafl-multiplay のルールの貼り替え
- `tafl-multiplay` の「Realtime Database → ルール」に `board/tafl/database.rules.json` の中身を全部貼って公開する（`https://raw.githubusercontent.com/core-calmdust/aicoding/main/tafl/database.rules.json`）。
  タフル・アゴンの部分は今までと同じ。公開するまで2ゲームのオンラインは「準備中」（ほかは何も変わらない）。公開後は次に開いたときから使える。
- 追加の設定（Authentication・承認済みドメイン・App Check）は不要（タフル・アゴンと同じプロジェクト）。
- 2026-11-19 夕方：2ゲームに引き分けの提案を足した（ルールが変わったので、それより前に貼った場合は貼り直し）。
- **2026-11-19 公開済み**（ユーザー。プロジェクトの表示名を Tafl-Agon-Group に改名）。2ゲームのオンラインは使える状態。

## 0. 現在の状態

- 新しいクライアントのコードは `main` に公開済みです。
- データベースが**旧ルールのままでも、これまでどおり動きます**。本番の各プロジェクトで、非公開ルームを使って確認済みです。
- 新ルールを公開すると、各ページはそれを自動で検出して新しい精算方式に切り替わります。ページを開き直すだけで切り替わり、コードの再公開は不要です。
- ルールを貼り替えた瞬間に進行中だったレート戦は、旧方式で作られた対局のためレート対象外になることがあります。利用者が少ない時間帯に公開してください。
- ルールは手で編集せず、`shared/tools/secrules.py` を直して `python3 shared/tools/secrules.py` で作り直す前提です。

## 0.1 持ち時間フィッシャーの追加（2026-11-08）：ルールの貼り替えが必要

将棋とリバーシのオンラインに持ち時間「フィッシャー 5分＋1手10秒」（`tc: 'fis'`）を足しました。次の2つのプロジェクトだけ、ルールを貼り替えてください（手順は下の (a)）。

| ゲーム | Firebase projectId | 貼り付けるルールファイル |
|---|---|---|
| 将棋 | `shogi-multiplay` | `board/shogi/database.rules.json` |
| リバーシ | `reversi-multiplay` | `board/reversi/database.rules.json` |

- 変わったのは `tcs` に `fis`（持ち時間5分・秒読みなし・1手10秒加算）が増えたことと、読める節 `secf` が増えたことだけです。
- **貼り替えるまでは今までどおり動きます**（ページは `secf` が読めたときだけフィッシャーを選択肢に出します）。貼り替え後にページを開き直すと、持ち時間の選択肢に「フィッシャー」が出ます。
- ほかのゲームのルールファイルは変わっていません（もともとフィッシャー方式）。

## 1. ゲームごとの作業（2026-11-16 の統合前の一覧。いまのプロジェクトは 0.0 の表）

| ゲーム | Firebase projectId | (a) 貼り付けるルールファイル | (b) App Check |
|---|---|---|---|
| リバーシ | `reversi-multiplay` | `board/reversi/database.rules.json` | 登録する |
| 将棋 | `shogi-multiplay` | `board/shogi/database.rules.json` ※1 | 登録する |
| チェス | `chess-multiplay` | `chess/database.rules.json` | 登録する |
| 五目並べ・連珠 | `renju-multiplay` | `gomoku/database.rules.json` | 登録する |
| チェッカー | `checkers-multiplay` | `board/checkers/database.rules.json` | 登録する |
| ナイン・メンズ・モリス | `ninemens-multiplay` | `board/morris/database.rules.json` | 登録する |
| ドット＆ボックス | `dot-and-box-multiplay` | `dots/database.rules.json` | 登録する |
| バックギャモン | `backgammon-multi` | `board/backgammon/database.rules.json` | 登録する |
| ウゴルキ（2026-11-04 追加） | `ugolki-multiplay` | `ugolki/database.rules.json` | 登録する（サイトキー設定済み） |
| アゴン（2026-11-05 追加） | `agon-multiplay` | `agon/database.rules.json` | 登録する（サイトキー設定済み） |
| ウル王朝のゲーム（2026-11-05 追加） | `ur-multiplay` | `ur/database.rules.json` | 登録する（サイトキー設定済み） |
| コナネ（2026-11-06 追加） | `konane-multiplay` | `board/konane/database.rules.json` | 登録する（サイトキー設定済み） |
| セネト（2026-11-07 追加） | `senet-multiplay` | `senet/database.rules.json` | 登録する（サイトキー設定済み） |
| まいにち数独・すぴーど数独・さめが〜め・さんすうクロス（共用） | `everyday-sudoku-58be0` | `puzzle/sudoku/database.rules.json`（2026-12-01 さんすうクロスの `mx` 節を追加、同日 `mx/m`（月間スコア）を追加。全体を貼り替えて公開。既存の節は変更なし） | 登録する |
| 共通アカウント（ポータル・各ゲームの同期） | `board-game-atlas-a7055` | 変更なし（`shared/atlas-database.rules.json`） | 登録する |

※1 将棋の本番ルールは古い版のようです。テスト中に `profiles` への書き込みが拒否されました。今回のファイルを貼ればこの不具合も解消します。

### 新しいゲームのプロジェクトを作るとき（アゴンの例）
- Authentication：匿名と Google を有効化。承認済みドメインに `core-calmdust.github.io` を追加。
- Realtime Database（asia-southeast1）を作成し、(a) のルールを貼り付け。
- App Check：reCAPTCHA Enterprise のキーを登録（サイトキーは `<game>/firebase-config.js` に設定済み）。

### 注意：APIキーのリファラー制限（2026-11-08 の障害）
- Google Cloud の「APIとサービス → 認証情報」でブラウザ用 APIキーに「ウェブサイト」の制限をかけるときは、`core-calmdust.github.io/*` に加えて **`https://<projectId>.firebaseapp.com/*` と `https://<projectId>.web.app/*` を必ず入れる**。
- Google ログインのポップアップは `<projectId>.firebaseapp.com/__/auth/handler` で動き、同じキーで Firebase に問い合わせる。入っていないとポップアップが「The requested action is invalid.」で止まる（対局・データベースは動くので気づきにくい。ログイン用ページが設定を一時的に覚えるため、端末によってはしばらく通ってしまう）。
- 2026-11-08、将棋（shogi-multiplay）とチェス（chess-multiplay）でこれが起きていた（リバーシは制限なし）。firebaseapp.com / web.app を追加して解消。

### (a) ルールの貼り付け（ゲームごとに1回）

1. https://console.firebase.google.com で該当のプロジェクトを開きます。
2. 「構築 → Realtime Database → ルール」タブを開きます。
3. 表のファイルの中身を**全部**貼り付けて「公開」します。ファイルは次の URL からまとめてコピーできます（`<game>` はフォルダ名）。

   `https://raw.githubusercontent.com/core-calmdust/aicoding/main/<game>/database.rules.json`

4. 公開後にゲームページを開き直すと、自動で新方式になります。

### (b) App Check（reCAPTCHA v3）

1. **reCAPTCHA v3 のキーを作る**（全プロジェクト共通で1つで構いません）
   - https://www.google.com/recaptcha/admin/create を開き、種類は「スコアベース（v3）」を選びます。
   - ドメインは `core-calmdust.github.io` です。localhost は入れず、ローカル確認には手順5のデバッグトークンを使います。
   - 作成すると「サイトキー」（公開して問題ない）と「シークレットキー」（非公開）が表示されます。
2. **各プロジェクトに登録する**（上の表のすべてのプロジェクト）
   - Firebase コンソールで「App Check → アプリ」を開きます。
   - 該当のウェブアプリで「reCAPTCHA」を選び、**シークレットキー**を入力して保存します。
3. **サイトキーを Claude に送る**
   - Claude が各 `<game>/firebase-config.js` の `window.FIREBASE_APPCHECK_SITE_KEY` に設定して公開します。共通アカウントは `shared/atlas-firebase-config.js` の `ATLAS_APPCHECK_SITE_KEY` です。
   - 現在は `null` で、App Check は動いていません（何も壊れません）。
4. **キー入りのページが公開されてから、強制を有効にする**
   - 「App Check → API」で Realtime Database の「確認済みリクエスト」の割合が十分高くなるまで、1〜2日待ちます。古いキャッシュのページは未確認として数えられます。
   - 割合が十分になったら「**Realtime Database だけ**」を「適用（強制）」にします。Authentication は当面強制しなくて構いません。
   - 注意：強制後は、reCAPTCHA を遮断する一部の広告ブロッカーを使っている人はオンライン機能が使えなくなります。
5. **ローカルで試すとき**
   - `http://localhost:…/<game>/?appcheckdebug=1` を開くと、ブラウザのコンソールにデバッグトークンが出ます。
   - そのトークンを「App Check → アプリ → ︙ → デバッグトークンを管理」に登録します。

## 2. 守られるようになること（新ルール公開後）

- **レートの直接書き換え不可**
  - レート、対局数、勝敗数は、自分が実際に対戦した終局済みのレート戦を「精算」する書き込みと一緒にしか変えられません。
  - 1局につき1回だけです。増減は K（40／32／24）以内で、勝ちならプラス、負けならマイナスです。
  - 新規の記録は 1500 からしか作れません。
- **結果の相互確認**
  - 盤上で終わった対局は、両者が自分の結果を `res/<uid>` に申告し、一致した時だけレートが変わります。
  - 食い違った時は「結果が一致しないためレート対象外」と表示されます。
  - 投了は本人だけが書けます。時間切れと放棄はサーバー時刻で検証します。合意の引き分けは相手の申し出を受けた側だけが書けます。
- **負けの精算を逃げられない**
  - レート戦は作成時に両者へ紐付けられます（`open/<uid>`）。
  - 精算（または無効化）するまで次のレート戦は組めません。
  - 精算は起動時、毎分、対戦相手を探す前に自動で行われるため、途中でタブを閉じても結果は失われません。
- **対局記録の保護**
  - 書き込めるのは対局者2人だけです。手順は追記のみです。
  - 対局者、レート、持ち時間、ルール種別、レート対象フラグは変更できません。
  - 終局後は状態を変えられません。自分の持ち時間を増やすこともできません。
  - チェス、将棋、五目並べ、チェッカー、モリス、ウゴルキ、アゴンは手番順もルールで強制します。ウル王朝のゲームは追加手番があるため、記録の「次の手番（nt）」に従って手番を判定します。
- **レート戦の作成制限**
  - 2人とも対戦待ち（lobby）に入っていて、現在の正しいレートを使い、未精算の対局がない場合だけ作れます。
  - 架空の相手や、いない相手とのレート戦は作れません。
- **稼ぎ（ファーミング）対策**
  - 同じ相手とのレート変動は1日3局までです（UTC 基準）。
  - 対局数3未満の新規アカウントが相手の場合、K は半分になります。
- **その他**
  - チャットは同じ人が3秒に1回までです（サーバー時刻で判定）。
  - presence、プロフィール、同期データは本人だけが書けます。文字数とサイズの上限もあります。
  - 匿名から既存の Google アカウントへ切り替える時のレート引き継ぎは、本人だけが知る使い捨ての鍵で守られます。
- **App Check（強制後）**：このサイトのページ以外（スクリプトや改造クライアントからの直接アクセス）を拒否します。

## 3. まだ可能なこと（サーバー側の検証が必要）

- **不正な手の検出**：ルールでは盤面の正しさまで判定できません。リバーシのパス、ドット＆ボックスの連続手番、バックギャモンの手番も、ルールでは厳密に縛れません。
- **おはじき系（キャロム・クロキノール）の物理**：打った側の端末が結果の局面を書き、相手はそれに合わせます（物理は端末ごとにビット単位で一致しないため）。ルールで守れるのは手番（`nt`）・1打45秒・局面は打った時しか変えられない・記録の不変項目（`k` など）まで。受け取った側は局面の形（駒の数・色・範囲・ショットの範囲）を確かめ、おかしければ「食い違い」で終わらせます（レート対象外）が、**もっともらしい嘘の結果（入っていない駒を入れたことにする等）は見抜けません**。サーバーで再計算するには Cloud Functions（下の §4）が必要です。
- **改造クライアントによる「無効化」**：盤上の終局でわざと食い違う結果を申告すれば、その対局をレート対象外にできます。レートを**得る**ことはできませんが、負けを無効にすることはできます。
- **複数アカウント**：匿名ログインで別アカウントを作ること自体は止められません（新規は 1500 から、相手のレートへの影響は半分）。
- **ランキング系**：まいにち数独、すぴーど数独、さめが〜めのスコアは自己申告で、ルールでは範囲と書き込み回数のチェックだけです。
- **App Check の限界**：本物のブラウザでページを操作する不正は防げません。

## 4. 将来のオプション3（Blaze プラン＋Cloud Functions）で加わること

- 終局時に Cloud Functions が手順をサーバーで再生し、正しい手と結果を判定してレートを計算します。
- その段階で players はクライアントから完全に書き込み禁止にします。
- データの形（`games/<gid>` の `moves`・`res`・`j`・`lm`、`open/<uid>`、`pc/<uid>/<opp>`）はそのまま使えます。
  - 関数は `games/{gid}/status` の変化で起動します。
  - 判定結果で `players` を書き、`open` を消します。
  - その後 `players` のルールを `.write: false` にするだけで切り替えられます。
- 合わせて次のことができます。
  - バックギャモンのサイコロをサーバーで振る
  - 不正の疑いがある行動（食い違いの多発など）の記録と通知
  - 古い対局データの自動掃除
  - ランキングスコアの再検証

## 5. 実施済みの確認

- **ルール単体テスト**：Firebase エミュレーターで1ゲームあたり123〜136項目、全8ゲーム合格（ウゴルキ・アゴンはチェッカーと同じ構成で生成。エミュレーターでの個別テストは未実施）。
- **ページを使った通しテスト**：実際のゲームページ（本物の SDK）を2ブラウザで動かし、エミュレーター上で次の流れを全8ゲームで確認しました。
  - 新ルール：対戦成立 → 手番どおりの指し手 → 投了 → 両者精算、改ざんの拒否、結果の食い違い、チャット制限
  - 旧ルール：従来方式での対戦と精算
- **モック（`?mock=1`、`&secold=1` で旧方式）**：全8ゲームで同じ流れを確認しました。
- **本番（旧ルール）**：非公開ルームでの対局を全8ゲームで確認しました（指し手、投了、結果処理）。テスト用の記録、ルーム、対局、匿名アカウントは削除済みです。数独系3ページは初期化を確認しました。

## 6. 共通仕様への追加案（game-conventions 用の1段落）

> **オンライン対戦の改ざん対策（全オンラインゲーム共通）**：オンライン対戦を持つゲームは、`shared/tools/secrules.py` で生成した Realtime Database ルールを使い、クライアント側は `shared/onlinesec.js` で精算する。プレイヤーのレート・対局数・勝敗は、自分が対局者で終局済みのレート戦（作成時に `open/<uid>` で両者へ紐付け）を精算する一括書き込みでしか変えられない（増減は K 以内、対局数＋1、同一相手は1日3局まで、新規アカウント相手は K 半分）。盤上の終局は両者が `res/<uid>` に自分の結果を申告し、一致したときだけ有効とする（食い違いはレート対象外と表示）。投了・時間切れ・放棄・合意引き分けは記録とサーバー時刻で判定する。対局記録は対局者のみ・手順は追記のみ・対局者／レート対象／持ち時間は不変・終局は一度だけとする。精算は起動時・毎分・検索前に再試行し、途中で閉じても結果が失われないようにする。チャットは3秒に1回。新しいゲームを足すときは `secrules.py` の GAMES に設定を追加してルールを生成し、エミュレーターのテストを通してから公開する。各ゲームの `firebase-config.js` には `FIREBASE_APPCHECK_SITE_KEY`（null＝無効）を置き、App Check（reCAPTCHA v3）を有効化できるようにする。
