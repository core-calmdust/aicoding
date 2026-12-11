# 囲碁（board/go/）仕様

URL: https://core-calmdust.github.io/aicoding/board/go/ （2026-10-22 main に公開）

## ルール
- 5〜19路（選択肢 19/13/9/7/5＋その他）。日本ルール（地＋アゲハマ）／中国ルール（面積）。単純コウ＋同形反復（スーパーコウ）禁止。
- コミの既定：9路以上 日本6.5／中国7.5（日本の定番）。小路盤は理論値＋0.5：中国 5路24.5・6路3.5・7路8.5・8路9.5、日本はそれぞれ1目低い（23.5・2.5・7.5・8.5）。置き碁あり。
- 終局：パス2回 → 整地（死に石はネットの地予測で自動判定、タップで修正）→ 確定／対局再開。
- AIは相手がパスした直後か盤が決着済み（全空点の地予測|own|≥0.8かつ空点<6割）のときだけパスする（小路盤で序盤からパスしないように）。

## 表示
- 盤デザイン8種（榧・新榧・桂・漆・竹・和紙・夜桜・藍）、石4種（themes.js）。榧・新榧は柾目、桂は板目の年輪テクスチャ（細く控えめな晩材線、導管、光沢）。
- 座標は既定で上辺と左辺の2辺（日本の本・ソフトの一般的な形）。オプション「座標を4辺に」。拡大表示（レッスン等）は見えている盤端に出す。
- 石の直径は線間隔の0.94倍（隣と重ならない）。石画像は256px。

## AI（engine.c → engine_simd.wasm / engine.wasm、Web Worker engine.js）
- ネット：vibego（Sander Land、CC BY 4.0、KataGo kata1-b18 から蒸留）。軽量 s4 b7c106（net_light 2.5MB）・強い s9 b10c128（net_strong 4.8MB）、fp16。常に19×19入力で小盤は左上。こちらで学習したものではない。
- （2026-11-19）PRO の「評価ネット」に「最強」（vibego s11 b12c152nbt-pat、`net_xl.bin.gz` 7.8MB、計算は強いの約1.7倍）を追加。スレッドの版は3つのネットを共有メモリに持つ（`net_sel` 0/1/2）。PRO の「計算：GPU」と組み合わせるのを勧める（help に記載）。
- 探索：KataGo式 PUCT（cpuct log、FPU、目数効用、LCB）。Winograd 畳み込み＋SIMD。
- wasm スタック 4MB・stack-first（深いシチョウ読みでのスタック溢れ対策）。トラップ後はインスタンスを作り直し、AIは再試行（パス扱いにしない）。
- **32段階（2026-10-28 付け直し、2026-11-08 に28〜32を追加）**：18級〜1級（1〜18）・初段〜八段（19〜26）・アマ最強（27）・最強 I〜V（28〜32、時間で考える）。他ゲームの「15級〜五段・20段階」とは異なる（実測に合わせた）。表示は app.js と atlas/games/go.js の RANKS 表。
  - 1〜20は方策サンプリング（T・slip・top）、21 軽量3訪問（三段）、22 軽量6（四段）、23 軽量12（五段）、24 軽量20（六段）、25 軽量32（七段）、26 強い64（八段）、27 強い160（アマ最強）。28〜32「最強 I〜V」は強いネットで1手 1.25・2.5・5・10・20秒（1段階ごとに2倍、addendum の最上位レベルの規定）、訪問数の上限なし、全スレッド（レート戦も）。決まった手（最多訪問の手が残り時間で抜かれない）は早く打つ。9路未満は時間半分。名前 `lv.top2`〜`lv.top6`、説明 `lvd.t`（「全コア・1手{s}秒」）。
  - スレッドの使い方（2026-11-08）：28〜32は端末が報告する全コア（`1 + MTEngine.maxHelpers()`。スマホはプールの既定数）。ページを開いた直後でスレッドの準備がまだなら最大4秒待つ。1〜27は1スレッドのまま（同じ訪問数を複数スレッドで読むと virtual loss で弱くなることを対局で確認したため。速さのためだけにスレッドを使うと実測の段級がずれる：MODEL_CARD.md）。木のノード数はスレッド数と時間から見積もって `job.nodes`（最大400万＝256MB、確保できなければ従来の40万）。
  - 段級の根拠：KataGo公式の人間らしく打つモデル（b18c384nbt-humanv0、1手1評価）との19路対局（各6〜10局、MODEL_CARD.md に表）。11級・8級・三段・六段は前後の中間設定で未計測。最強はKataGo本体b28の生の方策（探索なし）に0勝4敗、人間モデル九段には強い64訪問で6勝0敗。
  - 計測は作業環境で KataGo v1.15.3 eigen 版（GitHub公式リリース）を実行（サイトには含めない）。tools/vs-gnugo.mjs に GTP_CMD で任意のGTPエンジンを指定できる。
- **数値指標はEGF換算（GoR）**：1級＝2000、初段＝2100、五段2500まで100刻み、六段2550・七段2600・八段2650・アマ最強2700（トップアマ相当）。18級は300。「EGF 3000」などプロ超えに見える表記は使わない（本作最強はKataGo本体の生の方策に及ばない）。モデルカードの表にEGF換算列あり。
- レーティング戦：9路、5分＋秒読み20秒、RT_LV＝EGF換算（app.js egfOf）、開始値1000、予備選3局（Placement）。最強 I〜V の RT は 2800・2900・3000・3100・3200（`TOP_RT`、アマ最強2700から1段階 +100 の推定。人間との対局での確認ではない：MODEL_CARD.md「最上位レベル」）。レート戦の最強 I〜V は AI の持ち時間から `min(レベルの時間, 残り/10 + 秒読み×0.75)`（`rtTimedBudget`）で読む。

## コンテンツ（すべて14言語：2026-11-07 に ru・zh-TW・id・tr を追加）
- 多言語の注意：UI辞書は tools/i18n/<lang>.json（online_<lang>.json）→ tools/build_i18n.py で i18n.js の2行目を生成（3〜4行目の ls.toList/ls.toOpen は手書き。build_i18n.py は3行目以降をそのまま残す）。コーチは coach.js（ja/en）＋ coach-i18n.js の GoCoach.merge（残り12言語。i18n-langs.js の coverage には数えられない）。
- lessons.json の4言語は tools/data/lessons-i18n.json にも入れてある（lessons-build.mjs で再生成しても残る）。ウォームアップ（step.ramp と rampUi）は lessons-ramps.mjs が10言語の L(...) で書くが、書き出し時に tools/keep-langs.js が英文の同じ文言の4言語を今の lessons.json から引き継ぐ（英文を変えた・足した文言だけ4言語が無くなり、一覧が表示される）。
- openings.json は tools/openings-build.mjs が tools/data/openings-joseki.json・openings-fuseki.json（ja/en のみ）から作る。ja/en 以外の12言語は英文が同じ文言について今の openings.json から引き継ぐ（keep-langs.js）。英文を変えた文言は訳を足す（i18n-langs.js extract/apply）。
- lessons.json：6コース21ステップ×5問（ソルバー／エンジン検証）。生成 tools/lessons-build.mjs（訳は tools/data/lessons-i18n.json を合成）。
- openings.json：7カテゴリ45本（定石23：星・小目・三々/高目/目外し・AI定石、布石22：基本・9/13路・置き碁）。全手解説・変化図・練習問題。生成 tools/joseki/、tools/fuseki-*.mjs、検証 tools/check-openings.mjs。置き碁は評価値を表示しない。
- puzzles.json：詰碁10テーマ×50＝500問（取る・シチョウゲタ・ウッテガエシ・生き/殺し1手3手・5手以上・攻め合い・手筋）。ソルバー tsumego.js（GoTsumego.solve/reached）、生成 tools/gen-tsumego.mjs、検証 tools/test-tsumego.mjs。対象の石に△印。今日の一問あり。

## オンライン
- Firebase はリバーシのプロジェクト reversi-multiplay の節 board/go/（FIREBASE_ROOT）（2026-11-16 統合）。ルールは board/reversi/database.rules.json に入る（secrules.py 生成の改ざん対策版）。App Check は reCAPTCHA Enterprise サイトキー設定済み（強制は確認済みリクエストが十分になってから Realtime Database のみ）。共通アカウントの GAME_AUTH に 'go' 追加済み。
- online.js（window.GoOnline）／online-ui.js。日本ルール・コミ6.5固定、盤 v=9/13/19、フィッシャー（9路5分+5秒、13路10分+10秒、19路20分+15秒）。手は K64 2文字（パス '__'）。
- 部屋で対戦の設定（2026-12-09）：部屋を作る人が盤のサイズ（5〜19路）・ルール（日本／中国、8路以下は中国）・コミ（自動＝ルールの既定／0.5〜7.5）・置石（2〜9、7路以上、コミ0.5）・自分の色（ランダム／黒／白）を選べる（shared/olroom.js、localStorage go-room-opts）。部屋とゲームに `o`（"n=13;r=cn;k=auto;h=2;c=b"）、持ち時間 v はサイズに近い 9/13/19 のもの（tcForN）。online.js `gspec(g)` が o を読み、`rp(g, s)` で置石の初期局面から再生する。置石の対局は黒（下手）が最初に自動でパス '__' を送り、白が先に打つ（記録の1手目は必ずパス、UI は olOff() で1手ずらす）。レート戦は従来どおり（日本ルール・コミ6.5・置石なし）。
- パス2回後は両クライアントが軽量ネットで死に石判定→先着がトランザクションで結果確定、res/<uid> 一致でレート反映。
- 公開前テストの匿名プロフィール「Player5761」が1件 players に残っている（コンソールで削除可）。

## ポータル
- shared/atlas.js GAMES/UPDATES/READ/NAME_GAMES、atlas/icons3d.js ICONS.go（images/atlas/go.webp、他と同じ大きさにトリミング）、atlas/table3d.js MODELS.go、atlas/i18n.js about.go/hist.go。
- 3D（五目並べの碁盤モデル atlas/models/goban.js を共用、MODELS.go(live,{n}) を追加。15路は変更なし）：
  - atlas/rules/go.js：ゴイシペン案内のルール整備10ステップ（9路、10言語）。
  - atlas/games/go.js：ちゃぶ台対局（9/13/19路、日本ルール、パス2回→自動整地、AIは ../board/go/engine.js、Lv1〜32（ちゃぶ台は分離していないので最強 I〜V も1スレッド）、レベルの rating はEGF換算）。ボードカードは2行目に「持ち時間｜碁盤サイズ」（1行目の強さ｜手番と同じ列）。
  - atlas/skin/go.js：go/?skin=atlas のフル3D（石の落下・取り上げアニメ、最終手、整地の死に石表示、5〜19路で盤再生成、盤デザイン「榧3D」「漆・沈金3D」）。盤の大きさは2D版とほぼ同じ（手前の側面と脚は少しはみ出す）。フル3Dではレッスン・詰碁の拡大表示はせず全盤表示。
  - 3Dの「漆」盤の側面（2026-11-13 作り直し、五目並べと共通の `atlas/models/goban.js`）：canvas で描いた沈金（ベクター調）をやめ、将棋の蒔絵盤と同じ作り方の絵にした（金粉を粒単位で蒔く・高蒔絵の陰影・毛彫り）。4面：正面＝山水楼閣、右＝松に鶴（月・波）、奥＝扇流し（扇に金の飛鶴）、左＝梅に月（老梅・流水）。絵は `images/atlas/shogi3d/go-lacquer-<0…3>.webp` と `-m`（R高さ・G粗さ・B金属）、`atlas/tools/shogi-tex.html` の `makie('go0…go3')` で描いて `shogi-tex.py` で書き出す。材質は蒔絵盤と同じ（金属度 ×0.5、深い透明漆）。
  - atlas/app.js FULL_SKIN に go。

## 保存キー
- aicoding-go（設定）、-lessons、-puzzles、-open、-daily、-rated、aicoding-go-rules-seen、go-online-*。

## 本編のマルチスレッド（2026-11-08）
- `engine_mt.wasm`（engine.c を `-DMT`、tools/build.sh）：全スレッドで1本の木を育てる tree-parallel MCTS（virtual loss、葉の評価は1スレッドだけ、両方のネットを共有メモリに `net_sel`）。通常版の wasm は1バイトも変わらない。`sw.js`（light）、`mt-helper.js`、`engine.js?…&mt=1`。
- ベンチマーク `board/go/bench.html`（noindex・どこからもリンクしない）：本編と同じ分離（sw.js の DIP）と `engine_mt.wasm` で、9路・19路の各5局面をスレッド数 1, 2, 4, 8, …, `hardwareConcurrency` で一定時間読み、visits/s・1スレッド比・効率・1スレッド長時間の基準との最善手一致を表にする。「結果をコピー」で文字列に。`engine.js` の analyze は `job.nodes`（木のノード数の上限）を受け取る。
- スレッドを使う：ヒント・形勢の分析・コーチ・検討ボックス、AI の最強 I〜V（28〜32、全スレッド、レート戦も）。1〜27は1スレッドのまま（同じ訪問数では並列の方が弱い）。PRO のスレッド数（訪問数のレベルは既定1、28〜32は全スレッド）を2以上にすると AI の手もスレッドで。情報行に「visits/s」（全スレッドの合計）。測定は MODEL_CARD.md。

## 対局設定の Pro モード（2026-11-08）
対局設定の「AIの強さ」の PRO ボタン（`shared/proset.js`、addendum「対局設定の Pro モード」）。探索するレベル（engine.js LEVELS 21〜27：ネット／探索回数／時間、28〜32：強いネット・時間・全スレッド）を元に、項目：思考の制限（時間 0.1〜60 秒／探索回数 1〜2万）、スレッド数（本編のマルチスレッドがオンのとき、どの制限でも。既定1、訪問数の上限は全スレッドの合計）、評価ネット（軽量／強い）。方策だけで打つレベル（1〜20）で変えると、探索する AI になる。ページの `PRO_GO` は engine.js LEVELS の写し。値は `think` の `job.params`（`net`／`visits`／`time`）。レート戦では使わない。戦績のキーは `ai:pro…`、相手名に「PRO」。
- （2026-11-19）KataGo との比較：`board/go/tools/katago-ladder.sh <KataGo net> [strong|xl] [訪問数] [局数] [並列数] [KataGo の訪問数…]`（Mac で KataGo を入れて実行。こちらは PRO の訪問数固定の探索を Node で、KataGo は1スレッド maxVisits）。結果は `board/go/tools/katago-ladder.txt`。`vs-gnugo.mjs` に `AI_NET` / `AI_VISITS`、`workerhost.mjs` を現在の engine.js に合わせて修正（self.location など）。
