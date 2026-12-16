# CART RUSH / トロッコ・ラッシュ（bitbox/games/cart/、YOKO 640×480）仕様

BITBOX の 640×480 基板の擬似3D作品（こあ 2026-12-15「Bitbox専用筐体（擬似3D）企画…」の企画1）。games.js では `pre: true`（PRE-ALPHA）。キャラ・曲・見た目はすべてオリジナル。

## 1. ひとことで

大地震の夜、崩れはじめたボルト鉱山。夜明けには坑道が埋まり、伝説の大鉱脈も失われる。見習い鉱夫ノラ（14歳、金色に塗られる前の黄色いヘルメット・赤いスカーフ・三つ編み）が、祖父ボルトじいの古いトロッコ7号でカナリアのピコと坑道を下る。体をかたむけて宝石を取り、崩れる線路を跳び、梁の下はかがみ、分かれ道は自分で選ぶ。5つの坑（COPPER HOLLOW・CRYSTAL GROTTO・MAGMA WORKS・GLACIER VEIN・MOTHER LODE）。エンディングは大鉱脈→崖を抜けて朝日へ→金のヘルメット（現場監督）。

- 画面：線路空間の擬似3D（render.js：区間ごとの床・壁・天井のテクスチャをスキャンラインで、物は奥からスプライト）。カメラはトロッコの後ろ上（CAM_BACK 3.4・CAM_UP 2.3）、トロッコは画面下の決まった高さに描き、横位置だけ投影（アウトラン型）。
- ファイル：i18n.js（14言語）・jpfont.js（生成）・art.js（パレット・トロッコとピコの絵）・world.js（坑の台本・テクスチャ・練習線）・props.js（物のスプライト）・sky.js（洞窟・空の全周パノラマ）・render.js・faces.js（会話の顔と場面の絵）・music.js・game.js（走行・ルール・HUD）・screens.js（タイトル・物語・カード類）・tut.js・select.js。印刷物（cab/）は次の PR。

## 2. 操作・手触り（game.js の T）

- ←→：体をかたむける（LEAN、REACH 1.3 で横の宝石に届く）。↓：かがむ（梁・コウモリ・火の玉の下）。↑：RUSH（メーター満タンで、RUSH_T 240 フレームの高速。岩・梁を砕く 300点、穴は自動で跳ぶ）。A（Z/Space）：ジャンプ（JUMP 0.17・GRAV 0.01）。B（X/Shift）：ブレーキ。パッドのアナログ左右も LEAN（IN.ax）。
- 速さ：V0 0.42 を基準に下り坂で増える（SLOPE）、上限 VMAX 0.72、RUSH 0.86、ブレーキ 0.2。
- 急カーブ：横の力（v²×曲率）が許容（TIP0 0.62＋曲がる側へのかたむけ・ブレーキで増える）を超えると片輪（TWO WHEELS!）→ 続くと脱線（DERAIL_T 80 フレーム止まる）。カーブの手前で警告と矢印（world.js tk.warn）。
- 線路の穴（gap）・崩れる線路（crumble、近づくと崩れ始める）：跳ばないと落ちて FALL_SEC 3秒のロス。落石・つらら（近づくと落ちる）・岩：跳ぶ。間欠泉：吹いていない時に通るか跳ぶ。当たると減速して宝石を少し落とす（HIT_T）。
- 宝石：ルビー100・エメラルド200・サファイア300・ダイヤ1000（各坑に1〜4、取りにくい所）・金塊50・懐中時計（+3秒）。続けて取ると CHAIN（×2〜×5、CHAIN_T 100）。宝石で RUSH メーターがたまる（RUSH_GEM 4・ダイヤ 25）。
- 分かれ道（FORK_S 3.6・FORK_L 30）：ホールに入ると上に GEMS／SAFE の看板、ホールの中（壁まで14より前）で←→に倒すとポイントが切り替わる（S.sw、レベルを作り直す）。既定は SAFE（短く時計あり）、GEMS は長く宝石とダイヤが多い。
  - 壁の先で線路の横ずれ（OF）がとぶので、railX・投影・物の位置はそこで補間しない。カメラの横位置もずれの分だけ一緒に動かす（camera の C.of）。
- 時間＝レースゲーム方式：坑ごとに開始の秒数と駅（CHECK POINT）2つで足す秒数（world.js STAGES の time・cps）×モード（EASY ×1.25・HARD ×0.92）。残りは次の坑へ持ち越し。12万点ごとに +10秒（BB.ext）。
  - 現在値：COPPER 26／+16／+17、CRYSTAL 22／+15／+19、MAGMA 21／+16／+19、GLACIER 22／+14／+20、MOTHER LODE 26／+14／+19。
  - 目安（/tmp の sim：自動操縦が5坑を通す）：RUSH を使うと各坑 46〜54秒で、残り 7〜15秒（1面は多め）。RUSH なしの完璧な走りは2〜5面で残り0〜4秒（5面は時間切れ）＝RUSH と GEMS の道が時間を生む作り。各坑の長さは約1650〜1900区間（2026-12-15 に1ブロックずつ足して約48秒に）。
- 坑クリアのボーナス：ダイヤ全部 10000・ノーミス 5000・最後の坑は残り1秒100点。

## 3. モード・記録

- DAY SHIFT（EASY）／NIGHT SHIFT（NORMAL）／DEEP SHIFT（HARD）／PRACTICE（select.js：真鍮の札、ヘルメットの灯り、ピコ、シフトカード、ON SHIFT の判）。MODES：time・cont（3/3/1）・hint（ピコの声かけ：EASY は全部、NORMAL は見えにくい物だけ、HARD なし）。
- スコア表はモードごと（RECKEY cart-<mode>）。途中セーブは play・intro（canSave）、saveLabel は SHAFT n。
- チュートリアル7レッスン（tut.js、練習線 PRACTICE SPUR の1周ループ）：かたむけて宝石4・岩を2回跳ぶ・穴を跳ぶ・梁を2回くぐる・急カーブ・分かれ道で GEMS・RUSH。練習線はレッスンごとの区間（横の宝石×3組・岩×3・穴・梁×3・右カーブ・分かれ道）に分け、レッスンは区間の頭（TUT の z0）で止めて約1.7秒読ませてから走らせる（待つ間はかたむけだけ効く）。区間の終わり（zEnd）を未達で越えたら「ONE MORE TRY!」で頭へ戻す（前は1周ぜんぶ走らされた）。自動操縦で全部通ることを確認（約37秒）、入力なしでは同じレッスンを繰り返す。
- 宝石の描画位置は objAt の o.x（render.js standing()）。PR 6558 では items の x を渡しておらず、横の宝石が全部線路の真ん中に描かれていた（当たりは横）。置き物を足すときは o.x を必ず渡す。右側の小物は左右反転して描くが、文字のある箱（v1・v4）は反転しない。

## 4. 画面

- タイトル（CART / RUSH! のロゴと線路、日本語では「トロッコ・ラッシュ」のドット文字）→ キャスト（THE NIGHT SHIFT・DOWN THE LINE）→ スコア（黒板の BEST MINERS）→ デモ（自動操縦）。
- 物語4場面（地震の夜の櫓・事務所のボルトじい・ノラ・坑口）、坑の開始は鎖で下りる真鍮の札（TIME・STATIONS と GO! の判）、クリアは黒板の SHIFT REPORT と PERFECT／GOOD SHIFT の判、時間切れ、コンティニュー（燃え尽きていくランプ）、GAME OVER（落盤と CAVED IN! の判）、エンディング（大鉱脈・朝日・事務所・金のヘルメット・THE END）、ネーム入力（引換札、20秒の時限制＝共通の BBSel.entryTick・entryClock、見出しは時計を避けて x 296）。
- 日本語の文は CartJP（16ドット、`python3 tools/bitbox-jpfont.py <DotGothic16 の files> cart`。i18n.js の `/* JA */`〜`/* /JA */` の全非ASCII。ブロック内に日本語コメントを書かない）。
- 坑ごとの見た目：銅（木組みの坑道・夕焼けの峡谷の架台）、水晶（青い結晶の洞窟・地底湖の橋）、マグマ（溶岩の上の橋・火の玉・間欠泉）、氷河（つらら・オーロラの下の架台）、大鉱脈（金の洞窟・夜明け）。

## 5. 曲（music.js）

title・story・select・st0〜st4・rush・train・intro・clear・timeup・cont・over・entry・ending、効果音41。`node tools/bitbox-music-check.js cart` で全声部の長さをそろえ、`node tools/bitbox-music-clash.js cart` で旋律と伴奏のぶつかりを見る。
- 作風（ゲーム音楽の定番ではなく、題材に合ったスケール感：開拓時代の鉱山鉄道）：トレインビート（ゴーストハット＋スネアの「チャッガチャッガ」）、バンジョーのフォワードロールを書き下ろした伴奏（ROLL・ROLLB・PINCH）、フィドル／ハーモニカ（harp：音の頭でしゃくり上げる）の旋律、根音と5度のブンチャ・ベース。title＝西部のバラード（G、ハーモニカ）、st0 銅＝ブルーグラスのブレイクダウン（G）、st1 水晶＝リディアの G# が響く D、st2 マグマ＝アンダルシア終止（Am G F E）と金床のリム、st3 氷河＝ハイ・ロンサムのロ短調、st4 大鉱脈＝ト短調のギャロップからト長調へ抜けるブリッジ、rush＝倍速のブレイクダウン（RUSH 中だけ）、ending＝タイトルをホルンと弦で。構成は piece()：イントロ→ここからループ：A→B→ハモり付きA→ブリッジ（BROOM EXPRESS と同じ道具を写している）。
- 聴いてもらう用の書き出し：/mnt/project-files/bitbox/audio/cart-*.mp3。

## 7. 検査

- `node --check` 全ファイル、`node tools/bitbox-music-check.js cart`、Playwright で ?g=cart を開き（ctx.route で http://t.local/）、BBX.game の newGame / startStage / 各 mode を 640×480 キャンバスに draw して全画面を撮る。分かれ道は壁の前後（i0+24〜34）を細かく撮って、カメラが壁に向かないこと。
- 時間の検査は S.demo=true（autopilot）で5坑を通し、駅ごとの残りと持ち越しを見る（RUSH あり／なし）。

- チュートリアルの字（js/tutfont）：CART RUSH の文で足りない字・語だけを既存ファイルに足した（ja 7字・zh 10・zh-TW 11・ko 5・hi 23語・ar 25語。既存の字は変えない。hi/ar は既存の語を描き直して縦位置を一致させてから足す）。app.js の TF 番号は 6。

## 8. 筐体の印刷物（cab/）

- cab/art.js（window.CART_ART、SVG）：トロッコ7号に乗って迫るノラ（体をかたむけ、ヘルメットの灯り・ランタン・車輪の火花・縁のピコ）、立ちのノラ（腰に手／つるはしを掲げる／手をふる）、ランタンを掲げるボルトじい、ピコ（とまる／飛んで歌う）、宝石4種・金塊・懐中時計、岩・低い梁・線路の穴・コウモリ・火の玉・つらら、分かれ道の標識（宝石と時計の絵だけで言語に依らない）、金のヘルメット、つるはし、レバーとボタン。インクの縁取り・ベタ塗り＋1段の影・ハイライトの絵本調。グラデーションは rg() が DEFS に積み、svg() がその絵の defs に入れる。
- cab/cabinet.js（window.CART_CAB）：坑道ポスター。ランタンの灯る木組みの坑道（tunnel：遠近の枠・線路と枕木）、崩れる天井（collapse）、車輪の火花（sparks、半透明の光は可：bitbox-spec §2）、パネルはリベット留めのトロッコの鋼板に測量図の羊皮紙、見出しは真鍮の銘板、値段は鉱夫の真鍮のピットタグ、BOLT MINE EST. 1898 の紋章。ロゴはタイトル画面に合わせて金の「CART」（リベット付き）と赤熱の「RUSH!」、下にレールの弧。
- 左カード：ロゴ・DOWN THE BOLT MINE・坑道の絵・キャッチ（黄黒の危険帯）・あそびかた3つ・操作（レバーの3役を1行に）・RUSH のヒント・ボルトじいとピコ・1プレイ ¥100。右カード：夜番の3人・線路にあるもの8つ・得点（宝石・金塊・チェーン×5・SMASH/BIG AIR/DRIFT 300・ダイヤ全部10000・ノーミス5000・最後の坑の残り1秒100・12万点ごと+10秒）。長い言語は FS で本文を縮める。
- フォント：`python3 tools/bitbox-cabfont.py DelaGothicOne-Regular.ttf MPLUSRounded1c-ExtraBold.ttf cart`（TTF は raw.githubusercontent.com/google/fonts、pip の fonttools・brotli）。中・韓・ヒンディー・アラビアは端末のフォント。
- 下見：cab/_cab.html?l=ja&v=cards|big|other。
