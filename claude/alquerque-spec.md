# アルケルケ（board/alquerque/）仕様メモ

- ページは board/fanorona/ のスクリプト（app.js・engine.js・online など）を `window.GAME = { id: 'alquerque', rules: ['alq', 'alqf'] … }` で動かす。エンジンの点番号は全盤共通で r×9+c（5×5でも9刻み）。
- 2D盤：絨毯（medallion 既定・kilim・patch）、carved・chalk・damask、abstract・dark。駒：brass（既定、金と青）ほか。

## 3D（ポータル、2026-11-05）
- 盤（atlas/models/alquerque.js）：ユーザー指定「アラブの香りを感じるボード」→ ダマスカスの寄木象嵌盤。くるみ材、外周に骨・黒檀・レモンウッドの三角モザイク帯と小さな菱形の市松（骨の象嵌線で区切る）、四隅に真珠母貝の八芒星（ハータム）、中央の盤面はレモンウッドに淡い八芒星のロゼット、線は黒檀の縁取りの真珠母貝、点は真鍮の鋲。取った駒は上下の赤いベルベットのトレイ（盤に彫り込み）。テクスチャは色・高さ（→法線）・粗さ/金属の3キャンバスに同時に描く。
- 駒：真鍮（白・八芒星の彫り）／ブロンズに藍の七宝（黒・金線の八芒星）。円盤なので転がらない（userData.noRoll）。
- userData はファノロナの盤と同じ契約（pt, rest, groove{at,y,step}, piece(col, scale) → { ball, r }）なので、ファノロナのフル機能スキン（atlas/skin/fanorona.js、GAME.id で分岐）とちゃぶ台アダプタ（atlas/games/fanorona.js の GAMES.alquerque、rule 'alq'）を共用。
- 三角形数：盤＋駒 約3.4万。ショーケース scale 1.3。
- ルールコース（atlas/rules/alquerque.js、案内役マンカラビ g-gem）：9ステップ（2Dチュートリアル TOUR_ALQ の局面）、連続取りは必ず続ける、正解で自動で次へ。`window.__aqRules`。
- ポータル：FULL_SKIN に alquerque、Atlas3D.alquerque（levels 20、kyu/dan 表記はファノロナと同じ）。

## 3D盤6種・駒6組（2026-12-11）
- ユーザー指示「コナネ・アルケルケ・ファノロナも6種の盤駒に。最高峰の工芸品・歴史的遺産レベル。歴史／モダン・アブストラクト／提案／おしゃれ・Luxury」。既存のダマスカス象嵌は既定のまま。
- 盤（`Table3D.BOARDS.alquerque`、保存キー `atlas-alquerque-board3`）：damascus「ダマスカス象嵌」（既定、実行時にキャンバスで描く）、cloister「回廊の石」（中世の回廊のベンチに刻まれた盤：石灰岩・V溝・点のくぼみ・メレルスの落書き・正の字・石工の印・鉛のちぎり）、alhambra「アルハンブラのタイル」（杉の額縁・星と十字のゼリージュ帯・白地・黒釉の線・青い星の点）、triangles「風車のコンポジション」（漆喰の板に4つの風車＝光線の三角を交互に、真鍮の点。ファノロナの「三角のコンポジション」と名前を分けた）、astrolabe「アストロラーベ」（真鍮の板にトレドの投影線・銀の象嵌線・目盛り・紺のベルベット・黒檀の台）、hardedge「ハードエッジ」（現代アート：盤全体と側面まで続く大きな色面＝電気的な青・ピンクの太陽・ライムの斜面・オレンジの3本縞・黒い太陽、境目はくっきり。線と点は白に黒の縁。[こあ 2026-12-11] シャグリーン→「もっとモダンアート路線で」リズムの円→「色調が風車と被る」群青と金箔→「方向性が違う、モダンアート路線でカラー・テーマを変えて、現代アートっぽさ」色の重なり→「もっと大胆に変えて良い」でこの盤に。保存値 shagreen・rhythm・ultra・overlap は hardedge に読み替え。既定の駒は deco）。
- 駒（`Table3D.PIECES.alquerque`、`atlas-alquerque-pc3`、未選択なら盤の組＝ models/alquerque.js SET_OF）：brass「真鍮と七宝」 bone「骨と鹿角」 lustre「ラスター彩」 mono「磁器と玄武岩」 astro「銀と青鋼」 pop「ハードエッジの漆」（[こあ 2026-12-11]「オニキスの駒をハードエッジに合わせたものに」で白蝶貝とオニキス deco から置き換え：艶のある白・黒の漆の円盤、面に盤と同じ色面（白＝ピンクの太陽とオレンジの縞、黒＝青の四分円とライムの縞）、縁にピンク／ライムの帯。保存値 deco は pop に読み替え。ハードエッジの既定の駒）。
- [こあ 2026-12-11]「（アストロラーベで）色がこうなってしまう」：銀と青鋼の駒が暗い部屋（緑の羅紗など）で真っ黒に見えた＝鏡面の金属が暗い部屋を映していた。銀は metalness .5・粗さ .3 のサテン、青鋼は明るい青＋クリアコート、真鍮の星と縁も粗さを上げた。金属の駒は明るい部屋だけで確かめないこと。
- 盤・駒の選び方と作り直しは atlas/skin/fanorona.js・atlas/games/fanorona.js（GID 汎用、ファノロナと共通）。`board(rule, look)`、`userData.piece(col, scale)` は呼ぶたびに今の組で作る。
- 絵：`board/alquerque/tools/gen_alq3d.py <look>`（ALQ_RES=2 既定：512px/単位で描き、ノイズ・木目・ぼかしは 2048 相当で作って拡大＝見た目は同じで線・象嵌だけ倍の精細さ。/tmp/alq-src に 4096 の色・法線 PNG、alquerque/img に 2048＋-h 1024 の WebP（KTX2 が読めない時の代役）と側面 -s/-b。色は 0–255。1盤 約7分・メモリ数GB）→ `node board/alquerque/tools/bake_alq_ktx2.js <look>`（Basis Universal の basisu コマンド。色・法線は ETC1S、PC の粗さ・金属は UASTC（[こあ 2026-12-11]「結構線がガクガクしてる」：ETC1S の4×4ブロックが金属とつや消しの境目（象嵌の線）を階段にしていた。UASTC で滑らか、1盤 最大約2MB増。スマホは ETC1S のまま）。異方性フィルタは GPU の上限（最大16）、alquerque/img/k。PC は色・法線 4096・粗さ 2048、スマホは 1024。npm の ktx2-encoder（WASM）は約1200万画素までで 4096 を扱えないので basisu をソースからビルドする：手順はスクリプト先頭。[こあ 2026-12-11]「盤の解像度を上げてほしい（圧縮は前提）」）。KTX2 が読めなければ WebP、`?noktx` で無効。スマホは -h。絵を変えたら models/alquerque.js の V・KV を上げる。
- 見本：atlas/tools/boardicon.html?game=alquerque&look=（480→240）、boards.html（160×107）、alqpiece.html?set=（640×428→320×214 RGBA）。画像を変えたら tables3d.js の v を上げる。

## 対局設定の Pro モード（2026-11-08）
対局設定の「AIの強さ」の PRO ボタン（`shared/proset.js` の `ProSet.ladder()`、addendum「対局設定の Pro モード」）。項目：思考の制限（時間／深さ／局面数）、定跡（ファノロナ本来のルールのみ。既定は Lv.15 以上。アルケルケには出さない）、手のばらつき（深さで読むときだけ）。変えた値は board/fanorona/engine.js `think` の `cfg`（LEVELS と同じキー）で渡す。レート戦では使わない。戦績のキーは `ai:pro<レベル>`、相手名に「PRO」。

## 評価関数の Texel 調整（2026-11-14、採用せず）
- 強いレベルの評価（`alqHand()`）の重みを自己対局の勝敗に合わせたが、同じ時間で −37 Elo（400局）と弱くなったので変えていない。詳細は `claude/fanorona-spec.md`「評価関数の Texel 調整の検証」。

## パズル・レッスン・今日の一問（2026-11-14）
- ファノロナの仕組み（board/fanorona/app.js の PZBook v2・レッスン・今日の一問）をそのまま使い、データだけ board/alquerque/ に置く：`puzzles.json`（240問）、`lessons.json`（11ステップ×5問）。ルールはベル式（`alq`、対局設定の既定）。序盤コースはなし（`.ls-tabs [data-v=open]` だけ隠す）。
- 生成：`board/alquerque/tools/gen_puzzles.js`（約15秒）・`gen_lessons.js`（約10分）。共通の下回り `tools/alqlib.js`（board/fanorona/engine.js＋engine.wasm、終盤DB alqeg.bin.gz、ルール `alq`）。
- パズル（8テーマ×30）：ステップアップ＝step2・step3（2手・3手で勝て）、戦術＝route（1手で1枚得：跳ぶ道を選ぶ）・sac（2手で1枚得、初手は取りのない局面で駒を取らせる手）・gain2（2手で2枚得）・gain3（3手で2枚得）、終盤＝end4・end5（4手・5手で勝て）。勝ち＝全部取るか動けなくする。駒得＝手番の相手に取りがない状態で差が g 枚増える（engine.c puzzle()）。
  - 正しさ：初手の正解がただ一つ、ちょうど N 手（engine.c の総当たり。6枚以下は終盤DBで読み切り）。
  - 面白さ：`tools/fun.js`（claude/puzzle-fun-score.md）で70点以上、必要数の3倍以上を見て上位を採用。項目：options 20（初手の候補数）・key 20（いちばん多く取る手／取られない手が正解ではない）・tries 15（同じくらい取れる・安全な誤答の数）・depth 15・defence 10（正解のあとの相手の応手数）・paradox 15（正解が駒を取らせる手＝捨て駒、または最大の取りより少なく取る手）・natural 5。
  - 「1手で勝て」は満点条件上70点に届かないので入れない（レッスンの「全部取って勝つ」「動けなくして勝つ」で扱う）。
  - 実質1手の除外（全ゲーム共通ルールのアルケルケ版。取りが義務で合法手が少ないため読み替え）：正解手順（相手は最も粘る応手）で、2手目以降の自分の手のうち合法手が2つ以上ある手は、うまくいく手が1/3以下であること。そのうえで「本当に選ぶ手が1回以上ある」か「正解の初手のあと相手に3手以上の応手がある」こと（ステップアップ・戦術。終盤は対象外）。
  - 局面：ステップアップ・終盤はランダムな少数駒、戦術は4〜8枚ずつのランダムな中盤風の局面（エンジン同士の対局からは、取りの交換が長く続くため駒得の問題がほとんど取れない）。
  - 並び：手数の少ない順、同じなら合法手の少ない順。今日の一問は8テーマを曜日で回す（`daily`）。
  - テーマのバッジ：fanorona/app.js の PZ_TSVG に route・sac・gain3 を追加（step・end は数字）。
- レッスン：はじめてのアルケルケ（b_jump 取り返されない取り・b_chain 続けて跳ぶ・b_route 跳ぶ道を選ぶ・b_safe 取られない手・b_win 全部取って勝つ・b_block 動けなくして勝つ。正解の手の一覧 `ok`）、戦術（t_count 取り返しを数える・t_sac 捨て駒・t_quiet 静かな一手。エンジン評価 `sc`、1.5秒）、終盤（e_hunt・e_trap。終盤DBで正確）。
- 文言：alquerque/i18n-alq.js の最後のブロック（14言語）。パズル・レッスン・コーチのヒント（cr.tip.goodShot / missShot / allowShot）・棋譜の貼り付け説明（跳んで取る手は J）。あわせて、ルール説明（intro・tr.a*）が中国語・韓国語・スペイン語・フランス語・ポルトガル語・ドイツ語・ヒンディー語・アラビア語でファノロナの文章のままだったのを直した。
- 台帳：shared/atlas.js の GAMES（tags に daily・lessons・puzzles・variants、total pz 240・ls 11）と READ（`aicoding-alquerque-puzzles` / `-lessons` / `-daily`）。

## 本編のマルチスレッド（2026-11-14）
- ファノロナと同じ組（`shared/mtengine.js`、`engine_mt.wasm`＝YBW＋busy marks、Praline）をアルケルケのページでも有効にした。ページの `board/alquerque/sw.js`（ページの分離。中身はファノロナと同じ）、エンジンのファイルは `../board/fanorona/`（board/fanorona/app.js の `MT_DIR`）。主スレッドは `../board/fanorona/engine.js?…&g=alq&mt=1` で、アルケルケの終盤DB（alqeg）を共有メモリに読み、補助も引く。対象はファノロナと同じ（分析・ヒント・コーチ・検討ボックス・時間で考える四段・五段・PRO のスレッド数）。
- **ワーカーの入口はアルケルケのフォルダ（2026-11-20）**：`board/alquerque/engine.js`・`board/alquerque/mt-helper.js` は `../board/fanorona/` の同名ファイルを `importScripts` するだけの入口（エンジンのファイルは `self.FANORONA_BASE` から読む）。ワーカーのスクリプトはそのURLのスコープの Service Worker に振り分けられるため、`../board/fanorona/engine.js` を直接ワーカーにすると COOP モード（Safari・Firefox などでマルチスレッドをオン）で COEP ヘッダーが付かずブロックされ、AI がまったく指さなかった（DIP の Chrome では起きない）。大百科の3D（`atlas/games/fanorona.js`）は分離しないページなので `../board/fanorona/engine.js?…&g=alq` のまま。
- 2026-11-08 にアルケルケを1スレッドにした理由は記録がなく、性能の問題がないか調べてから有効にした：
  - 「本当に同時」のシミュレーション（board/fanorona/tools/mtsim をアルケルケ用に：`set_rule(5,5)`・`set_alq(1)`・alqeg、乱数の16局面、1スレッドの予算 3M局面で届く深さまで）：同じ深さまでの時間 2・4・8スレッド **×1.88／×2.96／×4.45**（幾何平均 ×1.84／×2.81／×4.13）。遅くなる局面はない（読みの少ない局面でも ×1.4 以上）。ファノロナ（×1.83／×3.43／×5.78）より伸びが小さいのは盤が小さく取りが義務で手が少ないためで、悪化ではない。
  - headless Chrome（作業機、2コア）：ページが分離され（crossOriginIsolated）、組で解析が動く。終盤DBの局面（6局面）で組と1スレッドの解析の値・手・exact が全部一致。
  - 要計測（Mac）：対局ページの実時間。

## レッスンの準備ステップ（2026-11-15、addendum「レッスンの段階化」）
- 4ステップに「準備 i/2」：b_chain（続けて跳ぶ）・b_safe（跳び返されない所へ）・b_block（動けなくする）・t_count（取り返しを数える）。それぞれ「考え方」（盤に矢印と印＋短い説明）と「やさしい練習」1問（採点なし。ヒント3段階：考え方→光る点→答え、誤答は戻してやり直し、「準備をとばす」）。
- データ：`tools/lesson_ramps.js`（局面と14言語の文）→ `node tools/gen_ramps.js` が lessons.json の各ステップに `ramp`、全体に `rampUi` を足す（問題は変えない）。練習の正解はルールで全部求める（max＝いちばん多く取る、safe＝相手が何も取れない、block＝相手が動けない、net＝取る数−相手の最大の取り返し）。考え方の手順（seq）は1手ずつ合法か確かめる。
- 画面は `board/fanorona/app.js` の準備ステップ（ウゴルキ・アゴン・コナネと同じ形。seq は `[手, 'ok'|'ng']` の列）。ファノロナは lessons.json に ramp がない間はこれまでどおり。


## 学習した評価関数と探索の検討（2026-11-20、`board/alquerque/MODEL_CARD.md`）
- **学習した評価の仕組み**（2026-11-22 に1周目のネットを採用：`board/fanorona/alqnet.bin.gz`、`ALQ_NETV = '1'`。四段・五段・PRO・分析だけが使う）：`board/fanorona/engine.c` の `aqnEval()`（`AQV & 16` とネットがあるときだけ）。
  入力は2視点 × 100（自駒25・相手駒25・相手が今跳べる自駒25・自分が今跳べる相手駒25、盤はその側が上へ進む向き）→ 64×2 → 16 → 1、整数だけ。
  ファイル `board/fanorona/alqnet.bin.gz`（`AQN1`、17,140 バイト）を置き、`board/fanorona/engine.js` の `ALQ_NETV` に版を入れると、ワーカー（`&g=alq`）が読む
  （ページの組では主スレッドが共有メモリに読み、補助も同じものを引く）。
- **使う所**：`engine.js` の `aqv(strong)` が探索ごとに `set_aqv` する。四段・五段・局面数の制限のない PRO・分析・ヒント・コーチは `AQV_STRONG`
  （ネットがあれば 27、なければ 11）、4級〜三段（局面数）は 11、15級〜5級（`values()`）は 0 のまま＝下のレベルは変えない。アルフォンソ式（`alqf`）は 11。
- **学習の道具**：`board/alquerque/tools/nnue/`（`run.sh` だけで ビルド→全コアで自己対局（既定2000万局面・1手1万6千局面）→学習→確認（局面数固定・時間固定の対局）→採用ファイル。
  途中再開・`WORK` でデータ置き場・`ROUNDS` で周回。`README.md` に手順と時間）。先生はこのエンジン自身（手作り評価）。
- **作業機の仮ネット（採用しない）**：自己対局 約18万〜38万局面で、手作り評価に 1手50ミリ秒 +51 Elo（200局 +74 −45 =81）、1手100ミリ秒 +47 Elo（200局 +79 −52 =69）。
  ネイティブ・`engine.wasm`・`engine_simd.wasm`・`engine_mt.wasm`（1スレッド・2スレッド）で値が一致（`tools/nnue/wasmcheck.js`）。
- **Texel が負けた理由**：速さではなく、勝敗だけに線形の重みを合わせたこと（結果と一緒に起きる「前へ進んでいる」を学ぶ。後ろへ戻れないので前進はむしろ待ちの手を減らす）と特徴の不足。
  ネットは探索値を主な教師（λ=0.7）にし、跳ばれうる駒を入力に入れた。読まない値の勝敗の当てはまり：手作り 0.619 → 仮ネット 0.580（探索値 0.557）。
- **探索の検討（採用せず、`engine.c` から外した）**：取りのない葉で跳ばれうる駒があれば1手読み足す（−20）、取りを与えない手を先に・相手に跳ばせる手は減らさない（負け越し）、
  LMR なし（+6）・強める（±0）、静止探索の置換表（深さ +0.05）。どれも誤差の内か負け。
- **終盤DBの拡張は見送り**：7枚（片側4枚まで）で展開 約34MB・ダウンロード 約9MB（今の約20倍）。6枚までの DB で 7〜8枚の局面の約5割はすでに読み切る。
- **3D（大百科のちゃぶ台）の AI**：`atlas/games/fanorona.js` のワーカーがアルケルケでも `&g=alq` を付けるようにした（前はファノロナの学習評価・終盤DBを読み、アルケルケの終盤DBを使っていなかった）。
- レベル表（大百科の RATING）：ネット採用（2026-11-22）で四段 2355→2390、五段 2500→2535（四段の1/10の時間で +60 Elo の ×0.55、MODEL_CARD「採用したネット」）。4級〜三段は変えない。トップの紹介文に「NNUE搭載・自己対局約2000万局面」（14言語）。キャッシュ：`engine.js?v=fb5s-pro1-mt1-aq4`（WV `20261122aq4`）、`alqnet.bin.gz?v=1`。
- アルケルケには定跡（`openings.json`）とレッスン紹介の追加文（`lux.json`）がない。`window.GAME` の `open: false`・`lux: false` で `board/fanorona/app.js` が読みに行かない（前は 404。2026-11-20 直した）。定跡を作るときはファイルを置いて `open: false` を外す。

## 推論の高速化（2026-11-20）
- `board/fanorona/engine.c` `aqnEval` を wasm SIMD に（1層目 i16x8、2層目 `i32x4.dot_i16x8`。値・局面数は同じ）。engine_simd.wasm のネットありの探索が約+30%。詳細は `board/alquerque/MODEL_CARD.md`「推論の高速化」。
- 版：fanorona/engine.js の `WV`（`v=20261120aq3`）、`engine.js?v=fb5s-pro1-mt1-aq3`（board/fanorona/app.js・index.html・bench.html・alquerque/index.html・atlas/games/fanorona.js・atlas/rules/alquerque.js・atlas/rules/fanorona.js）、`engine_mt.wasm?v=8`、app.js `…-qa2-ns1`（両ページ）、atlas/lazy.js の fanorona・alquerque（games/fanorona 12・rules 10／8）。

## アトラモ（2026-12-05 担当D、作り直し）
ゴルフの水準（体がゲームの道具・場所・記録、7体で別々の要素、Lvで豪華に、最上位は歴史の題材）で作り直した。体は `atlas/avatars/boss/alquerque.js`（盤と駒の色・材は `atlas/models/alquerque.js` のダマスカス象嵌に合わせた）。名前・体数・番号は変えていない。
- 1 パティオニャン：8角星を彫った真鍮の駒。2 ジュータンダ：盤の柄を織ったじゅうたんの巻き。3 イスファホー：10世紀の『歌の書』の写本。4 ファルコネロ：跳び越えて取る形（青い駒が真鍮の駒を跳ぶ）。5 カバジェリート：5×5の盤を描いた騎士の盾。6 アルハンゼル：アルハンブラの8角星のタイル。7 アルフォンレオ（UR）：1283年の『遊戯の書』の見開き（右にアルケルケの図、左に遊ぶ人の絵）。
- Lv：R 帽子（ジャスミンの花冠・ターバン・頭巾・かぶと・ティアラと額の金具・王冠）、SR 服や持ち物（マント・房飾りと鞍布・ひげと葦ペン・籠手・羽根と肩当て・首飾りと扇・マント）、SSR/UR 金と星。
- 声は14言語×7体×13行（`atlas/npc/v/<lang>/alquerque.js`、roster の v を alquerque1〜7 に）。称号を体に合わせて変え、豆知識に「『遊戯の書』では12こずつなので alquerque de doze」を足した（出典：Libro de los juegos、Wikipedia「Alquerque」「Libro de los juegos」）。
- ルール案内役はマンカラビ（宝石の甲虫）からラインモ（生きた5×5の盤、`images/atlas/av/linemo-1.webp`）に変え、羽音の「ブーン／Bzzz」を除いた。各言語の名前：ラインモ／Linemo／线盘摩／線盤摩／라인모／Лайнмо／लाइनमो／لاينمو。
- 4体目の跳躍：足もとに螺鈿の線と真鍮の鋲（出発点・取られる駒・着地点）、着地点に青い輪、手前に太い白い弧の点線と矢じりを足した。

### Lvの段階の強化（2026-12-05 担当D、4担当共通の方針・ゲームの史実の素材）
- Lvは道具の部分の素材を、このゲームの史実の素材・技法で格上げする：素焼き → 施釉タイル → アズレージョ（白地にコバルトの花、金の目地）。
- 仕組み：ボディファイルの `LADDER`（Lvごとの色・模様・つや・宝石）と `grade(g, tier)`。体の中で面積の大きい素材（最大3つ）だけを替える。生き物の頭（半径0.52未満の顔の楕円の1.7倍の内側：頭・耳・鼻）、帽子、持ち物、デカール（盤の模様）は替えない。模様のある正面（盤の面）には同じ素材の縁を付け、Lvごとに太くする（SSR/UR は四隅にそのゲームの石）。独立レビュー（担当A分）の指摘に合わせ、キットの汎用帽子（cap・straw・crown・turban・tiara・mortar・bigcrown・bandana・helmet など）・マント（capeOn）・SSR/UR の後ろのキラキラの弧と胸の金の飾り・全員同じ形の宝石の座は外した（そのゲームの文化の頭飾り：nemes・laurel・eboshi・feathers・fnpalm・aqjasmine などは残す）。
- 測り方：独立レビューと同じ（48px に縮めた隣の段の平均色差が全組12以上、UR の金の画素率0.10以下）。
- 2026-12-05 担当D 追記：模様のある正面の縁をこのゲームの形に（5×5の線の盤の縁（各辺に真鍮の鋲5つと、四隅に斜めの筋交い））。顔が道具に描かれた体は、格上げで顔のまわりが暗くなるときだけ元の素材の小さな板を顔の下に敷いて顔の明るさを保つ。
