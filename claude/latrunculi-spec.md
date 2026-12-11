# ルドゥス・ラトルンクロルム（board/latrunculi/）仕様

URL: https://core-calmdust.github.io/aicoding/board/latrunculi/ （cat: hist＝ヒストリカル、`also: ['chess']`。**ALPHA**（新作は ALPHA から。切り替えはユーザーの指示で）。2026-11-16 にトップページと大百科ポータルへ登録：下の「大百科への登録」）。テーマ色 #857055（2026-11-19、ユーザー：遺跡っぽさを強調。砂岩・土色。旧 #6a2358 ティリアン・パープル）。ページの UI は `uitheme.js`（狐とガチョウの uitheme.js と同じ方式：スタイルシートを読み、紫系の色を土色に写像した上書きを `html[data-ui=ruin]` に生成。暗い紺の帯も土色に。大百科スキンでは使わない）。

## ルール（確実性優先：古代のルールは失われており、すべて現代の復元）
出典（2026-11 確認）：Locus Ludi（フリブール大学）のルールシート「Ludus latrunculorum — Seneca variant / Piso variant」（U. Schädler 1994・2001 に基づく）、Wikipedia「Ludus latrunculorum」（ウァロ・オウィディウス・マルティアリス・『ピソ頌』・イシドルス・マクロビウス、ローマ時代ブリテンの 7×8・8×8・9×10 の盤、ヴィンドランダ、Museum Quintana のルール）。

盤は 8×8。黒（P1）が先手。ゲームタブで3つの復元を選ぶ（`engine.js` の RULES）。

| キー | 名前 | 内容 |
|---|---|---|
| `seneca`（既定） | シェードラー式 | 空の盤に20個ずつ交互に置く（置く間は取れない）→ 縦横1歩、または**味方の駒**を跳び越える（連続可・向きを変えてよい）。相手の駒を2個で両側から挟むと**裏返って動けなくなる**（incitus）。挟んだ側の**次の番のはじめに必ず1個取り除き**、それから1手動かす（複数挟んでいても1手に1個、どれを取るかは選ぶ）。挟んでいる2個のどちらかが挟まれると、挟まれていた駒は自由になる。裏返った駒は挟む役にならない。 |
| `piso` | ピソ式 | 置き方・1歩移動は同じ。跳び越えなし。挟んだ駒はその場で取る（複数同時も全部）。 |
| `quintana` | クインタナ式 | 16個ずつ手前2列に並べて開始。縦横に好きなだけ進む。挟んだらその場で取る。隅の特則なし。動けなくなった側の負け。 |

共通：
- 隅の駒は、隅のとなりの2マスを押さえると挟まれる（seneca・piso）。辺の駒は辺に沿って両側から。
- 自分から相手2個の間に入っても挟まれない（挟めるのは動かした駒で両側がそろったときだけ）。
- 同じ駒を続けて行ったり来たりさせない（直前の自分の手を逆に戻す手は不可）。
- 終了：どちらかが1個以下 → 多い方の勝ち。動かせる手がない → seneca・piso は取った数の多い方（同数は引き分け）、quintana は動けない側の負け。
- **quintana の同数ルール（2026-11-19 ユーザー：決着がつかないので → 後手勝ちは白に寄りすぎ → 調査）**：取り合いなしの手数制限（30手ずつ）で終わったとき取った数が同じなら、**相手の陣地（盤の向こう半分：黒は上の4段、白は下の4段）に入っている駒が多い方の勝ち**、それも同じなら**後手（白）の勝ち**（`RULES.quintana.tie = 'adv'`、`advDiff(pos)`、終わり方 `why: 'tie'`／`'tie2'`、文言 `res.why.tie`／`tie2`・大百科 `wTie`／`wTie2`）。評価は取った数が同じ間、手数が進むほど陣地の差（±3で頭打ち、同数なら白へ少し）× `TIE_W`（60）× quiet/QUIET_MAX。
  - 調査（AI同士 nk:20／80、ランダムな最初の2手、黒・白・引き分け）：同数は引き分け（旧）＝0-0-12（全局0対0）。同数は白の勝ち＝0-12-0（制限を50・70手ずつに延ばしても 0-12・1-11）。中央4×4の駒の多い方＝4-2-6。**相手陣の駒の多い方＝19-10-7（36局）**、1手で先に届く空きマスの多い方＝19-11-6（36局。人には数えにくい）。陣地の差が同じときの白勝ちを足すと相手陣式で黒19・白17。相手陣式は取り合いも増える（平均1.3個）。本番エンジン（評価に陣地の差を入れたもの）で計72局：黒42・白30（黒58%、先手の利の範囲）。黒に「2個以上多い」を求める版（`LT_KOMI=1`、tools 用）は黒7・白17 で白に寄りすぎたので不採用。
- **本作の取り決め**（対局を終わらせるため。出典はベルの「30手取りなし」規定を参考）：取り合いなしで30手ずつ（60手）続いたら終了し、取った数の多い方の勝ち・同数は引き分け（`QUIET_MAX`）。
- 出典で決まっていない点の扱い：跳び越えは Locus Ludi の本文どおり味方のみ（図Cの相手越えは採らない）。取り除き後に動かせる駒がなければ、取り除きだけで手番終了。先手は黒。

## エンジン（core.c → WebAssembly ＋ engine.js、Web Worker）
- **C／WebAssembly 化（2026-11-20、`board/latrunculi/MODEL_CARD.md`）**：ルール・探索・評価を `core.c` に移した（`tools/build-core.sh` → `core-wasm.js`＝SIMD 版 `LT_WASM` と SIMD なし版 `LT_WASM0`、`core_mt.wasm`＝`-DMT`）。engine.js は Worker と Node で `core-wasm.js` を同期で読み、`search`・`orderMoves`・`bestMove`（`ab_best`）・`rootValues`（`ab_values`）・`evaluate` をコアに任せる。ページ本体・読み込みの失敗・`LT_NOWASM=1` は今までの JS（予備）。**JS と WebAssembly は同じ手・同じ値・同じ局面数**：`tools/check_rules.js`（ランダムな局面で合法手の順番・指したあとの盤／裏返り／手持ち／取った数／往復禁止／手数／ハッシュ・hasMove・judge・評価・ネットの値と差分更新）と `tools/check_wasm.js`（局面数・深さで決まるレベルの探索）。局面のやりとりは `SQ`／`INC`／`IO[8..18]`、Zobrist キー・重み・LMR の表（`Math.log` から作った `LMRT`）は engine.js がコアに書く（`waRule`、setRule／setW／setOpt のたび）。評価はビットボード（同じ値で約6倍速い）。速さ：作業機で JS 約6万 → WebAssembly 約95万局面／秒。
- **マルチスレッド（2026-11-20）**：分離されたページでは `core_mt.wasm` を `shared/mtengine.js` のスレッドで（主＝`engine.js?v=…&mt=1`、補助＝`mt-helper.js`、Praline の Young Brothers Wait。`app.js` の `MCP`、コナネと同じ設定）。分離できないページは今までの `shared/mtsplit.js`（各 Worker の探索は WebAssembly、共有の置換表は JS の SH を import で使う）。計測ページ `board/latrunculi/bench.html`（bench-all.html にも追加）。Praline のマーク（praline-badge.js の一覧）にも追加。
- **学習した評価（NNUE）の仕組み（2026-11-20、まだネットは採用していない）**：`engine.js` の `NETS = { seneca, piso, quintana }` が空の間は手作り評価のまま。`board/latrunculi/nets/` にファイルを置いて名前を書くと、Worker が取得してそのルールの評価が「手作り評価＋ネットの補正」になる（`core.c`「the net」：入力366×2視点 → H → 1、SCReLU、差分更新。JS の予備は同じ整数を作り直しで計算）。学習はユーザーの Mac で `bash board/latrunculi/tools/nnue/run.sh`（自己対局 → 学習 → 確認 → 採用ファイル。手順・時間・採用基準は `tools/nnue/README.md` と MODEL_CARD）。Node のツールは `LT_NET_<rule>=ファイル` でネットを読む、`LT_NONET=1` で切る。
- 探索の追加（reverse futility・LMP・IIR・置く段階の強い LMR：`core.c` の `SX`、ltn の `smatch`）は対局で勝ち越さず不採用（MODEL_CARD）。
- 手 m = from + 64×to + 4096×(rm+1)。置く手は from = to。rm＝この番のはじめに取り除く裏返った駒（なければ −1）。取り除きだけの手は from = to = rm。
- `Pos`：sq（持ち主）・inc（裏返りの向き：1 横・2 縦・3 隅）・hand（置く残り）・cap（取った数）・last（直前の手：往復禁止）・quiet。`E.effect(pos, m)` が1手の中身（path・leap・blocks・takes・frees・rm）を返す：画面・コーチ・レッスン生成はすべてこれを使う。
- 棋譜：置く `d4`、移動 `d4-d5`、跳び `d4^d6`、取る `xe5`、挟む（裏返す）`!e5`、取り除いてから動く `xe5,d4-d5`。
- 評価（2026-11-19 強化）：特徴の重み付き和（`FN`：駒・裏返った駒・狙われた駒・動ける向き・並び・中央・隅・手持ち・両方向から狙われた駒・辺・挟んでいる駒・手番・**取り合いなしの手数が進んだときの駒得**（quietMat）・手番側が取り除ける相手の駒）。重みはルールごとに `tools/tune.js`（自己対局の勝敗へのロジスティック回帰＝Texel 法、seneca・piso は2巡）で求めた `TUNED[rule]`。
- 探索（2026-11-19 強化）：negamax（PVS）＋置換表＋キラー＋**ヒストリー**＋**LMR（log×log）**＋**null move**（移動の段階・取り除き中でないとき）＋**アスピレーション**＋静止探索（挟む手のみ、取り除きが残っていても stand pat）。駒数は差分で持ち、終局判定は合法手の有無だけを早めに調べる（`hasMove`）、評価の「相手が1手で届くか」は局面ごとに前計算（`reachMap`）。同じ深さの探索が約1.7倍速く、seneca の中盤では同じ深さまでの局面数が約1/50。
- **並列探索（2026-11-19）**：`shared/mtsplit.js`（コナネと同じ。ルートの手を Young Brothers Wait で分担、分離されたページでは `shared/mttt.js` の共有置換表、`sw.js`）。エンジンは `mtplan`／`mtv`／`mtkids`／`mtpv`／`mtfin`／`mtshare` に答える。使う所：分析・ヒント・コーチ・時間で考える Lv.19・20（レート戦も）。Lv.1〜18 は1スレッドのまま。作業機（2コア）で2スレッド動作を確認。
- **置く段階の定跡（2026-11-19）**：`book.js`（`self.LT_BOOK`、ワーカーが importScripts）。seneca・piso の最初の1手、その応手（対称8通りでまとめて10局面）、定跡の1手目と任意の応手のあとの3手目（`tools/book.js`、1局面1千万局面の探索）。探索で決める段（Lv.10〜）だけが使う。
- **評価の学習の続き（2026-11-19）**：重みを置く段階と動かす段階で別々に（30個）、特徴「1手で届く空きマスの差」（ctl）を追加。`tools/tune.js` は静かな局面（挟める手がなく、取り除きもない）だけで学習。piso は +117 Elo で採用、seneca（−158）・quintana（−35）は効果がなく、前の重みのまま。quintana は人が指しても引き分けが多いゲームで、評価では差がつきにくい。
- **レート戦の基準値 RT_LV（2026-11-19 実測）**：`tools/ladder.js`（既定ルール、となりのレベル同士 24〜36局、定跡あり）で段差を測り、Lv.1＝100 から積み上げ。上の段は取り合いなしの引き分けが多く差が出にくい（+25 未満は +25 とみなす）。Lv.19・20 は局面数2倍あたり約 +50 Elo（Lv.13〜18 の実測）からの推定。大百科の `atlas/games/latrunculi.js` の RATING も同じ値。**2026-11-20**：WebAssembly のコアで Lv.1〜18 は前と同じ手（局面数・深さで決まるため）。時間で考える Lv.19・20 は同じ時間で約16倍の局面を読む（同じ時間の旧 JS 比 seneca 1手0.1秒で +209 Elo）ので、各 +148 して 2950・3000（長い持ち時間では引き分けが増えて差が縮むので控えめに）。**2026-11-20 の点検**：quintana も同じ扱いでよい（同じ時間の旧 JS 比、1手0.1秒・120局で +90 −30 =0＝75.0%、約 +191 Elo。seneca +209・piso +232 と同じくらい）。Lv.18→19→20 の段差（`tools/ladder.js`、Lv.19・20 は局面数 105万・210万）は3ルールとも逆転なし：Lv.19 対 Lv.18 は quintana 75.0%（+191）・seneca 54.2%（+29）・piso 58.3%（+58）（各12局）、Lv.20 対 Lv.19 は seneca 66.7%（+120、12局）・quintana 53.1%（+22、96局）・piso 56.3%（+44、24局）。RT_LV と大百科の RATING は変えない（詳細は MODEL_CARD「レベル表」）。
- 不具合の修正（2026-11-19）：跳び先の探索の通し番号（Int32）が約21億回で桁あふれし無限ループになっていた（同じワーカーで30分以上考え続けると起こりうる）。上限で巻き戻す。
- クインタナ式の説明（2D のルール欄・大百科の種目カード、14言語）には「古代の記録をもとに遊べる形に再構成したルールで、決着がつかないことが多い」を添え、続けて本作の同数ルール（下）を書く（2026-11-19 ユーザー）。
- 強さの計測（`tools/match.js`、1手60ms・40局）：旧エンジン比 seneca 75%（約+190 Elo）・piso 82.5%（約+270 Elo）。quintana はほぼ引き分け（36/40）で差が出ない（2026-11-19 の同数ルールより前。今は決着がつく：上の 2026-11-20 の 120局は引き分け 0）。`tools/bench.js`・`bench2.js` は速度の計測。
- 20段階（Lv.表記）：Lv.1〜9 は深さ1〜3＋ノイズ、Lv.10 は1,200局面、Lv.11〜18 は局面数（3千〜20万）、Lv.19・20 は 1.5 秒・3 秒。負け確定は `resist`（いちばん遅く負ける手）。2026-11-19：AIが強くなって段差が不揃い（Lv.4 が Lv.3 より弱い、1段 +400 超）になったので Lv.1〜10 のノイズ・深さを組み直した（すべて上の段が勝ち越す）。
- ソルバー：`goalGood / goalMin / goalReply`（N 手以内に「取った数の差を+1（裏返った自分の駒が残らない）」または「勝ち」、相手は最長抵抗＋評価の良い受け）。
- 既知の課題：強いレベル同士は取り合いが少なく「30手」で終わりやすい（特に quintana）。

## 画面（board/konane/ から派生）
- **2D の盤6種・駒6種（2026-11-18 全面作り直し、ユーザー：石板＋立体風の駒（古代ローマ）・木工・アブストラクト・高級感＋2種）**。絵は `tools/gen_art2.py`（`tools/art.html` を headless Chrome で描く GLSL。`art-lib.js`＝ノイズ・8×8の格子・ライティング、`art-boards.js`＝盤と枠、`art-pieces.js`＝駒。浮き彫り・焼き絵・象嵌は SVG をテクスチャにする）→ `img/2d/`（`?v=1`）。**盤の絵に格子が焼き込んである**ので、ページの線（.grv・.grv-hl）は隠し、座標の文字だけ出す。盤 1536px・枠のタイル 512px（継ぎ目なし）・駒 320px。並びと保存キー（settings.bd / settings.pcs）：
  - 盤 `stone` 石板（**既定・先頭**。遺跡から発掘したような風化：浸食の凹凸・穴・ひび・欠けた縁・溝に詰まった土、褐色のまだら）・`wood` 木工（くるみ材2枚の本矧ぎ、格子はツゲを黒檀で挟んだ象嵌線、磨きの艶。**枠と盤が一枚の木**（2026-11-19 ユーザー：枠と盤の木目に境界を作らない）：枠は `fr-woodfield`（木だけ、background-size cover）、盤は `bd-woodgrid`（象嵌線だけの透過画像）を重ね、盤のまわりの輪（box-shadow）も消す。`bd-wood`＝両方を合わせたもの（ミニ盤用））・`abstract` アブストラクト（v5 2026-11-19：白い紙に、三角格子の重なる円（フラワーの線模様）を薄いグレーの細線で大きな円の中に敷き、中央にグレーの花を1輪（中心のまわりの6枚の花弁、濃淡2色のグレー。v6）。格子は細い中間グレー。枠はグレー。初版の土の色は他のゲームと似るので不採用）、細い墨線の格子。初版の土の色は他のゲームと似るので不採用）・`lux` ラピスと大理石（ラピスラズリとカラカッタ大理石の市松、金の象嵌の格子）・`giallo` 黄大理石（2026-11-19、モザイクの床から変更：ジャッロ・アンティコ（ローマの黄色い大理石）の磨いた一枚板。明るすぎないよう落ち着いた蜂蜜色、格子はロッソ・アンティコの赤い象嵌線）・`pompeii` ポンペイの赤（フレスコの赤、筆の黒線の格子、細かいひび・剥落）。**縁の線（金・オーカー）は座標の数字より外側**（端から 0.022 マス）。
  - 駒 `helm` 石の兜（既定。2026-11-19、胸像は2Dで気が散るので変更。v2：円い石の駒に、鶏冠のある兜の横顔を浮き彫り（縁の内側を少し沈め、黒は浮き彫りを明るく、縁を明るいグレーで縁取る）、白大理石と黒玄武岩。裏＝鑿で仕上げた台座の底と刻んだ輪）・`wood` 焼き絵の木駒（白樺とくるみ。表＝兜、裏＝月桂冠。焦げの広がり・炭化した黒・焼けた縁）・`abstract` 花（2026-11-19：盤の花と同じ6枚の花弁を嵌めたマットな駒。チャコールに淡い2色のグレー／生成りに中間の2色のグレー。裏＝輪だけ）・`coin` 金貨と銀貨（表＝月桂冠に SPQR、裏＝S·C）・`glass` ガラス（発掘されたローマンガラス。少し不揃いな形・気泡・虹色の風化膜。黒は光が抜けて光るコバルト、白は乳白。裏＝平らな底とポンテ痕）・`bone` 骨の駒（ろくろ挽きの骨の駒、彫った V 溝と中心の穴、溝の汚れ、挽き目。黒は染めた骨。裏＝刻んだ数字 VI）。駒はすべて真上から見た絵（横向きの像は使わない。app.js の `ANCHOR`・`PC_SIZE` は空）。
  - 作り方の方針（2026-11-18 ユーザー）：**ベクター感は極力出さない**（輪郭のくっきりした平坦な塗り・均一な線を避け、凹凸の陰影・にじみ・素材のむらで見せる）。
  - 設定は `settings.dv = 2`。dv のない保存（旧デザイン）は一度だけ stone / helm に切り替える。旧キーの読み替え：盤 marble・travertine→stone、tile→pompeii、slate・ivory→abstract、porphyry→lux、mosaic→giallo、駒 gem→coin、stone・bust→helm。
  - ミニ盤（レッスン・パズル・ルール・デザイン選び）も同じ絵（`pieceImg`、裏返りは赤い輪）。
  - 3D 盤も 2026-11-19 に 2D の新デザイン（`img/2d/`）から作り直した（下の「3D」）。旧来の `img/bd-*`・`fr-*`・`pc-*` はもう使っていない。
- 入力：置く段階は空きマスをタップ。動かす段階は駒→行き先。取り除く駒が1個なら自動、複数なら先に取り除く駒をタップ。
- 盤の上下：取った数・手持ち（置く段階）・動けない駒の数。右下に手番の案内（置く／取り除く／あと何手で終了）。
- ルール（RuleTour）：紹介 → 置く → 1歩 → 跳び越え → 挟むと裏返る → 次の番に取る → 助ける → 隅 → 間に入っても安全 → 勝ち負け → 3つのルール。課題のミニ盤には座標（下にa〜h、左に数字）を出す（課題文がマス名を使うため）。2026-11-19：跳び越え（c4→e4→e6、c4から跳んだときだけ正解）・挟む・助けるの配置に正解の手がなかったのを修正（3Dのルールコースと同じ配置に）。描き直しは `RuleTour.paint`（画像を読み直さず、ちらつかない）。
- レッスン7（tools/gen_content.js、正解集合はエンジンで計算）：はじめて4（挟む・辺・隅・助ける。跳んで挟む課題は作らない：跳び越された駒が同じマスへ1歩で入れるため、跳びだけが正解の局面にならない）、作戦3（挟まれない・2個挟む・2手で取る）。各5問・満点20・合格75。準備ステップ（ramp）は未実装。
  - **作り直し（2026-11-27 担当C、claude/lesson-quality.md ①〜⑨・追17・追52・追66・追72）**：35問を `board/latrunculi/tools/ls_gen_c.js` で作り直した。各レッスンの目標と不正解の文は `board/latrunculi/ls-facts.js`（2D と、のちの3D で共用）：goal（b_block 挟む・b_edge 辺の駒・b_corner 隅の駒・b_rescue 味方を自由に・s_safe 相手のどの応手でも自分の駒が挟まれない・s_double 2個以上・s_two 挟んで、相手のどの応手のあとも相手の駒が裏返ったまま＝エンジンの goalGood 2手 take とも一致）、wrong（`ls.ng.none`・`ls.b_rescue.ng`・`ls.s_safe.ng`・`ls.s_double.ng1`・`ls.s_two.ng`／`ng0` と、相手がすぐ挟める駒があればしっぽ `ls.ng.reply`、文は `board/latrunculi/i18n-lt-ls.js` の14言語）、marks（ヒントの印：挟めそうな相手の駒〈味方がとなりにいる〉、b_edge は辺に沿って、b_corner は隅のとなり、b_rescue は味方を挟んでいる2個、s_safe はねらわれた自分の駒、s_two は挟める相手の駒すべて。答えの駒そのものは光らせない）。答えは1つ（s_safe は2つまで）。機械チェックは `node tools/lesson-verify.js latrunculiLs`（`tools/lesson-verify-latrunculi-ls.js`、`--selftest`）。3D レッスン（atlas/ls-latrunculi.js）は担当D の3D卓アダプタのあと。
- パズル（同 gen_content.js、PZBook v2）：「N 手で駒を取れ」＝テーマ t2・t3・t4（駒を取れ）＋ corner（隅と辺）・double（テーマ別）、各50問（計250問）。最短がちょうど N 手・初手は2通りまで・（2手は）効かない挟みが別にある局面だけ。
  - **問題検証（2026-11-27 担当D、claude/lesson-quality.md ①〜⑨・追16・追42・追56・追72・追88）**：`tools/lesson-verify-latrunculi.js`（`node tools/lesson-verify.js latrunculi`、`--selftest`）。置換表つきの打ち切りなしの読みで、手数ちょうど・正解の集まり＝ページの goalGood（ワーカーの既定の予算で本手順の全段階）・テーマ（隅と辺＝正解手の全部が辺か隅の駒をはさむ、2個はさむ＝正解手の全部が2個以上、t2＝効かない挟みがある）・正解は2つまでで合法手の1/3以下・8通りの対称と色の入れかえで4マス以内の重なりなし（レッスンの問題とも）・10問ごとの段で d（外れ手＋2×n+1手で届く外れ手）が易→難。corner は d の順に並べ直した（puzzles.json?v=5）。
  - **外れた手（2D、追42・追88）**：`puzzleMove` は外れた手を戻さず、相手が goalReply（3D と同じ）で応じてそこで終わり、`board/latrunculi/pzwhy.js`（`LatrPzWhy.facts`・`text`、14言語）が盤で起きたことを赤い印つきで言う：はさんでいた駒をはさみ返されて相手の駒が表に戻った（wFree）・裏返っていた自分の駒を取り除かれた（wTook）・自分の駒をはさまれた（wHit）・ほかの受け（wRun）、最後の手は 差が広がらない（wLast）・はさんだが取り除くのは次の番（wLastBlk）・取ったが自分の駒が裏返ったまま（wLastPen）・対局が終わった（wEnd）。「残り{n}手では取れません」は機械チェックが本手順の全段階の全外れ手×応手で証明する。正解は「答えを見る」だけ。
- コーチ（coach.js、ja/en）：対局中に分析（振り返り）を開くとコーチの箱は隠れて振り返りがその位置に出る（閉じるとコーチに戻る）。候補手は方針が同じでも最大3手まで出す。方針分類＝勝ち筋・2個挟む・挟む・助ける・守る・跳ぶ・寄せる・並べる／離して置く。置く段階は定跡ではなく原則（並べる・隅を避ける）で解説。
- 振り返り解説：挟みを逃した・助けを逃した・挟まれる形を作った。
- **オンライン対戦（2026-11-19 ユーザー：オンライン対応に）**：タフルのプロジェクト `tafl-multiplay` の節 `board/latrunculi/`（`firebase-config.js` の `FIREBASE_ROOT`、前のプロジェクトはない）。`secrules.py` の latrunculi（host=('tafl','latrunculi')、3ルール＝`v`／`tc`：シェードラー式・ピソ式 8分＋1手5秒、クインタナ式 7分＋1手5秒、黒が先手で交互、引き分けの提案あり（2026-11-19 ユーザー。終局の引き分けもある）、放棄あり）→ `board/tafl/database.rules.json`。tafl-multiplay（表示名 Tafl-Agon-Group）にルールを公開済み（2026-11-19）。手は1手3文字（移動元・移動先・同じ元と先の合法手の中の番号。置く手・取り除きも含む）、両者がエンジンで再生して違法手を拒否。ロビー・レート戦（初期1500）・部屋・観戦・再戦・チャット・Google 連携は他のゲームと同じ（online.js／online-ui.js）。大百科のレート戦は相手 AI（フル機能版）／オンラインを選べる（atlas/app.js の FULL_AI_RT）。`?mock=1` で2タブの対局を確認済み（クインタナ式・シェードラー式とも最後まで）。
- **上のメニューにパズルは出さない（2026-11-19 ユーザー：引き分けの提案をつけたので）**：`#btnPuzzle` は隠し（HeaderBar の order からも外す）、パズルは授業／ルールの画面のタブ・新規対局ダイアログ・大百科から開く。引き分けのボタンはオンライン対局中だけ（online.css の `body.ai-live #btnDraw` を外した。AI は引き分けを受けない）。
- 言語：**14言語**（2026-11-16。残り12言語は i18n-lt-more.js・coach-i18n.js・lux.json。言語メニューは app.js の SUPPORTED / window.LT_LANGS。検査：全言語でキー206・コーチ113の抜けなし、差し込み記号一致、PC／スマホで表示確認。zh の題名「罗马强盗棋」は定訳未確認）。

## 3D（フル機能版 ?skin=atlas、2026-11-16）
- atlas/models/latrunculi.js（2026-11-19 作り直し。ユーザー：3D版＆フル版の完全対応／3D盤では駒に立体感（チェス的）／石板は遺跡から発掘したような雰囲気）：
  - 盤6種（Table3D.BOARDS.latrunculi、保存キー atlas-latrunculi-look）＝2D と同じキー：石板 stone（既定）・木工 wood・アブストラクト abstract・ラピスと大理石 lux・黄大理石 giallo・ポンペイの赤 pompeii。面は 2D の `img/2d/bd-*.webp?v=7`（wood は bd-woodgrid）、縁は `fr-*`（wood は fr-woodfield を1枚で）、法線は絵の明るさから。
  - 石板：欠けの多い不規則な輪郭（右奥の角が割れて落ちている）、側面は荒く下ほど土で汚れる（頂点色）、上面は縁に土・しみ・苔・ひび。盤は土の盛り（外周はテーブル面に沈む）に半ば埋まり、小石・割れた角の破片2つ・赤い土器片・移植ごてを周りに置く（フル機能版の画面は盤のまわりを少ししか見せないので、盛りと小物は盤から0.2〜0.7マス以内）。
  - 木工：真鍮の角金具（上面のL＋側面の巻き＋ビス）と台座。アブストラクト：濃い台の上に浮くスレートの盤、白い盤面は一段高いパネル。ラピス：絵の金を本物の金属に（metalnessMap）、金のモールと黒大理石の台座。黄大理石：縁と段つき台座はロッソ・アンティコ（コードで作る赤大理石）。ポンペイ：黒い縁に金の玉縁、絵の金線も金属。
  - 駒6種（Table3D.PIECES.latrunculi、atlas-latrunculi-pc3）＝2D と同じキー：石の兜 helm（既定。大理石／玄武岩の兜を台座に。横顔の向きで黒と白が向かい合う）・木 wood（ろくろ挽きのポーン。焦げの輪は 2026-11-19 ユーザー指示で外した）・花 abstract（台と茎の上に六弁の花）・硬貨 coin（3枚重ねの金貨／銀貨。2026-11-19 ユーザー：倒れた（裏返った）ときに分かりやすいので3枚に戻す。プルーフ貨幣：鏡面の地に図柄はつや消しの浮き彫り＝2D の絵から bump と roughness を作る。上面 SPQR、裏 S·C）・**大理石の柱**（キーは glass のまま。3D ではイオニア式の柱：四角い台座・トルス、溝彫りの柱身＝法線マップ、渦巻きの柱頭とアバクス。黒はヴェルデ・アンティコ、白はカッラーラ。2026-11-19 ユーザー：石細工でこだわりのチェス駒的な像で。マスに対して小さかったので1.18倍）・骨 bone（3枚重ねの円盤。同じ理由で3枚に戻す。上面に溝の輪、裏に VI）。
  - 石の駒（兜・柱）は古びた石（黄ばみ・汚れ・くぼみ、bump、つやなし。2026-11-19 ユーザー：プラスチックっぽい→古い感じに）。木工の盤は格子を彫って白木を埋めた見え方（縁に影、法線は線が沈む）、真鍮金具は金に近い光沢（上面は面取りした1枚のL字で縁が光る、2026-11-19 ユーザー：煌めき感を）。クリアコートは銀色に映り、完全な金属は暗い部屋で黒くなったので、金属度0.72＋ごく弱い自己発光で、どの部屋でも金色に見えるようにした。金具の上面は盤面から少し浮かせてちらつき（Zファイティング）を防ぐ。金具は影を落とさず受けもしない（薄い金属に影のギザギザがちらついた）。木の盤の象嵌線の凹みはぼかして浅く、盤面のクリアコートも弱めた（法線の鋭い縁がカメラの動きできらついた）。石板の側面は石灰岩（地層・くぼみ）、土の盛りは盤の下まで埋まり側面の根元にかかる（透けて見えていた、2026-11-19 ユーザー）。
  - ポリゴン（2026-11-19 ユーザー：削減を）：駒 360〜950、盤 900〜3600 三角形（旧 500〜1200／1700〜5000）。回転体は22分割前後、トーラス・押し出しの分割も最小限に。
  - 挟まれた駒（`Table3D.latrunculi.turn(g, k)`）：背の高い兜・木・花は横に倒れる、低い硬貨・ガラス・骨は裏返って 2D の裏面の絵（S·C／風化／VI）を見せる。
  - 旧キーの読み替え（tables3d.js）：盤 marble・travertine→stone、tile→pompeii、mosaic→giallo、porphyry→lux。駒 gem→glass、stone→helm、bronze→coin、terra→wood。名前は 2D の盤・駒の名前（14言語）。背景（BG2D）も土色に。フル機能版の数字プレートも紫→土色。
  - 画像：盤アイコン `atlas/img/boardic-latrunculi-<盤>.webp`・盤サムネ `board-latrunculi-<盤>.webp`（tools/boardicon.html、サムネは ?pcs=helm&el=42 640×480）、駒 `pc3-latrunculi-<駒>.webp`（新設 tools/ltpiece.html、640×428 el=25）。いずれも ?v=2。
- atlas/skin/latrunculi.js：2Dページの駒（syncPieces / animateMove / .inc クラス）を3Dに写す。置く＝上から落ちる、移動＝滑る、跳び＝味方を越えて弧を描く、取る＝浮いて消える、挟まれた駒＝その場で跳ねて裏返る（助けられたら表に戻る）。デザインタブの「3D盤」「3D駒」は共通の `AtlasSkin.rows3d`。レート戦・レッスン・パズル・コーチは2Dと同じものがそのまま3D盤で動く。
- サムネイル：atlas/img/boardic-latrunculi-*・board-latrunculi-*・pc3-latrunculi-*.webp（atlas/tools/boardicon.html?game=latrunculi&look=…[&pcs=…]）。

## 大百科への登録（2026-11-16、コナネと同じ形）
- **台帳**：`shared/atlas.js` の GAMES（`alpha: true`、released 2026-11-16、tags＝historical・ai・rated・daily・lessons・puzzles・variants・mobile。オンラインは 2026-11-19 から `online` タグあり（旧：Firebase 未作成なので `online` タグなし）と READ（パズル・レッスン・今日の一問・レート・ルール）。total＝パズル250・レッスン7。名前は14言語（ja「ルドゥス・ラトルンクロルム」／en「Ludus Latrunculorum」／zh「罗马兵棋」／ru「Латрункули」ほか）。
- **文言（14言語）**：`atlas/i18n.js` の `about.latrunculi`・`hist.latrunculi`、`atlas/gamelist-i18n.js` の一言、`shared/atlas-updates.js` の公開行、トップページ `index.html` の `lt.title`・`lt.desc`。
- **読み込み**：`atlas/lazy.js` に models／games／rules の3本。`atlas/app.js` の R3（アイコン images/atlas/latrunculi.webp は仮のまま）と FULL_SKIN。
- **ちゃぶ台対局**（`atlas/games/latrunculi.js`）：エンジン（`../board/latrunculi/engine.js` をページと Worker で）そのままの3ルール。カードの「種目」＝シェードラー式・ピソ式・クインタナ式（size 1・2・3。フル機能版へは `&size=` で渡り、`atlas/skin/latrunculi.js` が rule に直す）。モードは 対戦（AI Lv.1〜20・二人で対戦）／レート戦・パズル・レッスンはフル機能版（`?skin=atlas`）を開く。入力は2Dと同じ（置く＝空きマス、動かす＝駒→行き先、取り除く駒が複数なら先に選ぶ・1個なら自動）。置く＝落ちる、1歩・クインタナの直進＝滑る、跳び＝味方を越える弧、挟まれた駒＝跳ねて裏返る（**裏返った駒には細い赤い輪**）、助けたら表に戻る、取る＝浮いて消える。HUD の数字は置く間＝残りの手持ち、そのあと＝取った数。待った・ヒント・投了。引き分けの申し込みはなし（引き分けは「取った数が同じ」で終わったときだけ）。3D駒の切り替え（`atlas-pieces`）に追従。
- **3Dルールコース**（`atlas/rules/latrunculi.js`、案内はポンメェ `av/pawn-0`、11ステップ）：紹介 → 置く → 1歩 → 味方を跳び越える → 挟むと裏返る → 次の番に取る → 助ける → 隅 → 間に入っても安全 → 勝ち負け → 3つのルール。課題の正解はエンジンで判定。**3D盤には座標がないのでマス名を言わない**（「光っているマス」）。「タップ」は PC で「クリック」（shared/tapword.js）。
- **3D卓のパズル**（2026-11-27 担当D、claude/lesson-quality.md「3D未対応ゲームの対応」）：フル版と同じ board/latrunculi/puzzles.json（250問）と記録（`aicoding-latrunculi-puzzles` { '<theme>-<j>': ★ }・`aicoding-latrunculi-pz-last`・今日のパズル `aicoding-latrunculi-daily`）。`atlas/puzzles.js` の BOOK.latrunculi（kind `lt`、文は latrunculi/i18n-lt*.js を砂場で読む）・G.latrunculi（案内ポンメェ `av/pawn-0`）・AtlasMini.latrunculi（一覧のミニ盤、裏返りは赤い輪）、`atlas/app.js` の MXG。
  - アダプタ `atlas/games/latrunculi.js` の `ctx.pz`／`api.pz`（load・play・wait・undo・mark・moves・pos・start・goal・engine・good・reply。担当C のレッスンもこれを使う）。判定は2D と同じエンジン：正解の集まり＝goalGood（ワーカーの 'goal'）、相手の応手＝goalReply（'goalReply'）。番のはじめの取り除きは2D と同じく手に含まれる（1つなら自動、いくつかならタップで選ぶ、動ける駒がなければ取り除きだけを自動で指す）。
  - 詰めの決まり：途中で正誤を言わない。正しい手のあとは相手が応じて金色の印と「あと{n}手」、外れた手は戻さず相手が goalReply で応じ、赤い印とポンメェの文（`atlas/games/latrunculi-pz.js`、ja は5通りずつ・ほかの13言語は案内の文だけ持ち、盤の事実の文は board/latrunculi/pzwhy.js の14言語）。正しい手順は「答え」だけ。
  - 検証：`node tools/lesson-verify.js latrunculi`（3D の文の14言語・置き場所・赤い印のない事実 wEnd・wLast で赤い印を言わない・mid でほめない・puzzles.js が facts を言う・lazy.js が2本を読む、`--selftest` 11種）。セリフの点は lesson-quality.js の latrunculi/pz（2026-11-27 担当C：レッスンも3D卓に出たので PZ_ONLY から外し、latrunculi としても採点）。
- **3D卓のレッスン**（2026-11-27 担当C、claude/lesson-quality.md「3D未対応ゲームの対応」）：`atlas/ls-latrunculi.js`（lessons3d.js の DATA.latrunculi、案内ポンメェ、記録は2D と同じ `aicoding-latrunculi-lessons`）。READY＝7本35問すべて（はじめて b_block・b_edge・b_corner・b_rescue、作戦 s_safe・s_double・s_two。問題は 2026-11-27 担当C の作り直しのまま、lessons.json は2D と共用）。盤はパズルと同じアダプタ（`ctx.pz`／`api.pz`）。理由は board/latrunculi/ls-facts.js の盤の事実だけ：何も挟めない／1個だけ／味方が裏返ったまま相手の番のはじめに取られる／相手の応手が自分の駒を挟む（金の手）／挟み返されて助けられる（金の手）。正解は緑、きみの手は赤、文が言う相手の応手は金。ヒントは ls-facts.js marks の駒に金の輪（答えの駒そのものは光らせない）。ja はポンメェの文（5通りずつ）、ほかの13言語は2D の文で、マス名を言う文（{y}{t}{h}）は ls-latrunculi.js の NG3 にマス名なしの版。検証は `node tools/lesson-verify.js latrunculiLs`（全合法手×ja の各行・13言語の文、`--selftest` 14種）。
- **ヒストリア**（`atlas/historia/s/latrunculi.json`＋14言語、案内は同じポンメェ）：この spec と 2D の紹介文にある事実だけで構成（ウァロ・オウィディウス・マルティアリス・『ピソ頌』・ブリテン島の盤・中世のチェスの名・シェードラーの復元・クインタナ博物館）。地図のピン＝ローマ・ブリテン島・フリブール・キュンツィング（`atlas/mapdata.js` にも同じ内容）。
- **ボスと観戦キャラ**（`atlas/npc/roster.js`・`atlas/npc/t/<lang>.js`、14言語）：ボス7体（ロマメェ → ガラスニャン → ヨウヘイツネ → ウァロホー → シジンチュン → レギオガミ → ピソオン＝UR）。画像 `images/atlas/av/boss-latrunculi-<1〜7>-<0〜3>.webp`（atlas/tools/bosses.html で描画）。豆知識4行。
- **アトラモ（2026-12-05 ゴルフ水準に作り直し、手順 `claude/atlamo-howto.md`）**：体はどれもこのゲームの道具・記録そのもの（`atlas/avatars/boss/latrunculi.js`、`node tools/boss-render.js latrunculi`）。名前は従来のまま。

| Lv | 名前 | 体 | R | SR | SSR/UR |
|---|---|---|---|---|---|
| 1–3 | ロマメェ | 骨の駒（V溝の円盤3枚重ね）、羊の巻き毛と耳 | フェルトの羊飼い帽（ピレウス） | 紫の肩帯 | 金 |
| 4–6 | ガラスニャン | ローマガラスのドーム形の駒（緑、虹色の風化）、猫の耳としっぽ | 吹きガラスの竿 | 宝石の首飾り | 金 |
| 7–9 | ヨウヘイツネ | 兜の駒（大理石の兜・台座・赤い羽飾り）＝「兵士の遊び」の傭兵、狐の耳としっぽ | グラディウス | 赤いマント | 金 |
| 10–12 | ウァロホー | 二つ折りの蝋板（黒い蝋に格子と LATRVNCVLI・M·VARRO）、フクロウの羽角とめがね | 尖筆 | 白いトガ | 金 |
| 13–15 | シジンチュン | 詩のパピルスの巻物（半分ほどいて翼に）、鳥のくちばし・冠羽 | 月桂冠 | 竪琴 | 金 |
| 16–18 | レギオガミ | 軍団の盾スクトゥム（赤い湾曲した盾に8×8の盤と鷲の盾心）、狼の頭 | 兜と羽飾り | マントと投げ槍 | 金 |
| 19–20 | ピソオン（UR） | 掘り出された石の盤（8×8の刻線・ひび・欠けた角、足もとの土）、たてがみは黒白の兜の駒の輪、獅子の耳としっぽ（『ピソ頌』にたたえられた名手） | 月桂冠 | 紫のマント | 金、金の兜の駒 |

- 口調（v：`latrunculi1`〜`7`、`atlas/npc/v/<lang>/latrunculi.js`、14言語・各13行）：ロマメェ＝ねむい羊「メェ」、ガラスニャン＝ガラス職人「ニャ」、ヨウヘイツネ＝銀貨の傭兵、ウァロホー＝記録する学者「ホー」、シジンチュン＝詩人のお嬢様、レギオガミ＝軍団の兵士、ピソオン＝詩に残る名手の王。称号は `t/<lang>.js` の `bosses.latrunculi`（まめちしきは従来の4本）。
- ルールの案内役（2026-12-05）：**タブラッコ**（Tabulacco、zh 红盘盘）＝生きたポンペイの赤い盤（黒い台、上に8×8の格子と兜の駒、兜の駒の手）。画像 `images/atlas/av/tabula-1.webp`（旧ポンメェ pawn-0）。`atlas/rules/latrunculi.js` の GUIDE と各言語の name。
- **トップページ**：`index.html` の一覧（アゴンの次（2026-11-19 ユーザー指定、旧：セネトの次）、`alpha:true`）、アイコン `images/icons/latrunculi.svg`、JSON-LD。ゲーム一覧のサムネ `atlas/shots/latrunculi.webp`（tools/shots.js）。
- Praline のマーク：2026-11-20 から shared/praline-badge.js の一覧に入れた（core_mt.wasm の Young Brothers Wait）。tools/mtsim は対象外。

## 正式リリース（2026-11-19 ユーザー）
- ALPHA 表記を外した（index.html の alpha:true、shared/atlas.js の alpha: true。atlas.js の ?v= を全ページで上げた）。更新情報（shared/atlas-updates.js）に正式版の1行（新しい3D盤・駒6種、クインタナ式の決着）。

- 挟まれた駒：3枚重ねの硬貨・骨は縁で立ち、上の面を手前に向ける（2026-11-19 ユーザー：裏返しは分かりにくい。`userData.edge`）。兜・木・花・柱は横に倒れる。

## アイコンとSS（2026-11-19 ユーザー：今の3D盤の既定をモチーフに撮り直し）
- 大百科のアイコン `images/atlas/latrunculi.webp`（?v=13）：`atlas/icons3d.js` ICONS.latrunculi＝風化した石板の一角（溝を彫った格子・くぼみ・ひび、土で汚れた石灰岩の側面）に、本物の3D駒（models/latrunculi.js の石の兜、1.45倍）：黒・倒れた白（挟まれた）・黒が一列、奥に白。`atlas/tools/icons.html` は models/latrunculi.js も読む。icon-post.py で320×320。
- トップのアイコン `images/icons/latrunculi.svg`（?v=6、兜は大きく、見た目の重心で上下左右とも中央）：石板の色の地に彫った格子とひび、大きな白い大理石の兜（横顔、扇形の房飾り、丸い台座）を1つだけ（2026-11-19 ユーザー：兜一つでOK）。
- SS：トップ `images/latrunculi.webp`（?v=2、1200幅）・一覧 `atlas/shots/latrunculi.webp`（520×390、背景 #15110b、余白3%）＝3D の既定（石板×石の兜）の対局途中を斜め上（58°）から、盤（土の盛りまで）だけで切り出し。`tools/boardicon.html?game=latrunculi&look=stone&pcs=helm&el=58&w=1600&h=1300`。

## 未着手（次の作業）
- レッスンの準備ステップ、piso・quintana のレッスン／パズル、ルール違いタブ。
- 大百科：正式アイコン（icons3d.js のシーン＋書き出し。いまは仮の images/atlas/latrunculi.webp）、3D卓でのレート戦・パズル・レッスン（`atlas/app.js` RTG・`atlas/puzzles.js`・`atlas/lessons3d.js`。いまはフル機能版を開く）、種目カードの絵と説明を 2D のルールカードから作る `atlas/kindart.js`（2Dが14言語になってから。いまはアダプタ内の文言と簡易な絵）。
- AI：Mac で NNUE を学習して採用（run.sh の結果待ち）、そのあとレベル表の測り直し。
- OG 画像（images/latrunculi.webp）の撮り直し、オンライン対戦（tafl-multiplay の節 board/latrunculi/）。

## 保存キー
- aicoding-latrunculi（設定・対局）、-lessons、-puzzles、-daily、-rated、-rules、latrunculi-online-name。

## 画面の直し（2026-11-16 追記）
- **持ち時間のある対局（レート戦・オンライン）は、対局者の2人を上下に並べる**（`.card.players:has(.clk:not(:empty))`、2D・3D・PC・スマホ共通）。1行＝石・名前（R と側）・時計・数。横に2人並べたままだと時計の分だけ名前が「あな…」「AI L…」と切れ、スマホでは時計が名前に重なっていた。3D スキンは `atlas/skin/latrunculi.js` で共通スキン（skin.css）の2列指定を1列に上書きする。 時計は `min-width:4em`・等幅数字で2行の位置をそろえる（2026-11-16）。
- 時計のない対局で名前が箱に入らないとき（PC の 2D「AI Lv.6 · ガチョウ」など）は「…」で切らず2行に折り返す。
- 盤の右下の案内（`#prompt`）は1行のまま、入らなければ字を小さくする（`app.js` の `fitPrompt`、8px まで）。「…」で切らない。
- **既知の課題**：スマホ横持ち（844×390）の 3D スキン（`?skin=atlas`）は、大百科のヘッダー（64px）が残り、盤の下が切れる（盤は高さいっぱいに作られるがヘッダーの分だけ下にずれる）。`board/konane/` の 3D スキンも同じ状態なので、共通の作り（`board/ur/` の横持ちのような、ヘッダーを細いピルにする並び）を決めてから直す。2D の横持ちは盤が高さいっぱいに入り、遊べる。
- 3D スキンの PC のヘッダー：ゲーム名が長くてロゴの欄が狭くなり、下の英字（World Board Game Atlas）の右が切れていたので、欄の幅に合わせて字を小さくする（`atlas/skin/latrunculi.js`）。
- **大百科アイコン（2026-11-16）**：`atlas/icons3d.js` の ICONS.latrunculi を `atlas/tools/icons.html`（1920px で描画）→ `atlas/tools/icon-post.py` で `images/atlas/latrunculi.webp`（320×320、共通の位置規定どおり）。`atlas/app.js` の R3 に登録、画像の `?v=12`。

## 推論の高速化（2026-11-20）
- `core.c`：差分更新を親→子の1回の書き込みに（`accApply`）、出力層を wasm SIMD（`i32x4.dot_i16x8`）に。値・局面数は前と同じ（ネットなしの探索も同じ）。wasm SIMD のネットありの探索が約+7〜11%。詳細は `board/latrunculi/MODEL_CARD.md`「推論の高速化」。
- 版：`core-wasm.js?v=2`、`engine.js?v=10`（app.js・index.html・bench.html・atlas/games/latrunculi.js・atlas/rules/latrunculi.js）、`core_mt.wasm?v=2`、app.js `?v=18`、atlas/lazy.js の latrunculi（games 11・rules 4）。

## 検討ボックスのスレッド（2026-11-20、点検 #2929/#2938）
- 検討ボックス（`rvbox.js` の `pool()`）は、分離されたページでも `shared/mtsplit.js`（別の探索）で読んでいて、分析（`core_mt.wasm`、Praline の YBW）と深さ・値がずれていた。分析と同じ組に：分離されたページは `core_mt.wasm`（コーチの深読みなどでふさがっていれば1ワーカー、`mtsplit.js` には回さない）、分離されないページは今まで通り `mtsplit.js`。共通の決まりは addendum「検討ボックスのスレッド」。
- 確認：headless Chrome（Playwright、1440×900、2D と `?skin=atlas`）で、分離あり（DIP）・COOP モード・分離なしの各モードで対局の振り返りから検討ボックスを開き、読みが進んで候補手と値が出ること、分離ありでは `core_mt.wasm` の組で読むこと、分析と同じ局面で手と値が大きくずれないこと（αβ の値は深さの偶数・奇数で揺れる）、コンソールエラーなし（localhost の Firebase／reCAPTCHA を除く）。
- 版：`app.js?v=19`（`board/latrunculi/index.html`）。
- **分析・ヒント・コーチ・AI の手も（2026-11-20）**：`request()` も、分離されたページで `core_mt.wasm` の組がふさがっているとき（AI の手・コーチの深読み・検討ボックスが使用中）は `mtsplit.js` に回さず1ワーカーで読む（addendum「本編のマルチスレッド」の「使用中なら通常の1スレッドのワーカー」、チェス・チェッカー等と同じ）。分離されないページは今まで通り。確認：Playwright（headless Chrome）で分離あり（DIP）・COOP・分離なし × `?skin=atlas`（分離ありは 2D も）で、分析・ヒント・AI の手（時間で考えるレベル）・コーチの深読みと分析の同時、振り返りの検討ボックス＋コーチの深読み＋分析の同時で、値が出てエラーなし。分離ありでは `mtsplit.js` の組が一度も使われない（変更前はふさがっているとき使われていた）。版：`app.js?v=20`。

## NNUE の採用（2026-11-22）
- 1周目のネット（3ルール、計2000万局面、`board/latrunculi/nets/`、`engine.js` の `NETS`）。**Lv.19・20（時間）と分析・ヒント・コーチだけ**が使い、Lv.1〜18 は手作り評価のまま（`netUse`、スレッドの仕事は `mtNet`）。`RT_LV` の Lv.19〜 を +110。トップの紹介文に NNUE搭載・約2000万局面（14言語）。キャッシュ：`engine.js?v=11`、app.js `v=21`、大百科 `rules/latrunculi.js?v=6`。詳細は `board/latrunculi/MODEL_CARD.md`「採用したネット」。
- **天上（2026-11-22）**：人が遊ぶ Lv.1〜20（前の Lv.1〜15 と間の刻み5つ、〜2528）、天上Ⅰ〜Ⅵ＝前の Lv.16・18・19・20（手作り）とネットの Lv.19・20 の時間（エンジン Lv.21・22）。`LV_MAX` 26、`LVX`・`LV_MIG`（`lvV22`）、大百科 `levels: 26`・`pref.lvLt22`、`AtlasNPC.CEL.latrunculi` 20。キャッシュ `engine.js?v=12`、app.js `v=22`。詳細は `board/latrunculi/MODEL_CARD.md`「天上」。

### Lvの段階の強化（2026-12-05 担当D、4担当共通の方針・ゲームの史実の素材）
- Lvは道具の部分の素材を、このゲームの史実の素材・技法で格上げする：石 → 色大理石（白と赤の筋）→ ガラスと金箔（ローマのガラスの駒、紺のガラスに金箔）。
- 仕組み：ボディファイルの `LADDER`（Lvごとの色・模様・つや・宝石）と `grade(g, tier)`。体の中で面積の大きい素材（最大3つ）だけを替える。生き物の頭（半径0.52未満の顔の楕円の1.7倍の内側：頭・耳・鼻）、帽子、持ち物、デカール（盤の模様）は替えない。模様のある正面（盤の面）には同じ素材の縁を付け、Lvごとに太くする（SSR/UR は四隅にそのゲームの石）。独立レビュー（担当A分）の指摘に合わせ、キットの汎用帽子（cap・straw・crown・turban・tiara・mortar・bigcrown・bandana・helmet など）・マント（capeOn）・SSR/UR の後ろのキラキラの弧と胸の金の飾り・全員同じ形の宝石の座は外した（そのゲームの文化の頭飾り：nemes・laurel・eboshi・feathers・fnpalm・aqjasmine などは残す）。
- 測り方：独立レビューと同じ（48px に縮めた隣の段の平均色差が全組12以上、UR の金の画素率0.10以下）。
- 2026-12-05 担当D 追記：模様のある正面の縁をこのゲームの形に（ローマのタブラ・アンサタ（左右の蟻ほぞ形の取っ手））。顔が道具に描かれた体は、格上げで顔のまわりが暗くなるときだけ元の素材の小さな板を顔の下に敷いて顔の明るさを保つ。
