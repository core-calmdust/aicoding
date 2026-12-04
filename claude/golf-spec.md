# フリックリンクス（golf）仕様

大百科の**3D専用**オリジナルタイトル（2D版なし、2026-12-04 公開、**ALPHA**、カテゴリ action、ORIGINAL）。卓上に六角形のタイルを並べたコースで遊ぶおはじきゴルフ。キャロム・クロキノールと同じ「引っぱって離す」1回の操作で向きと強さを決める。テーマ色 #1f9d2f。
URL：https://core-calmdust.github.io/aicoding/atlas/#games/golf

## 構成
| ファイル | 役割 |
|---|---|
| `golf/engine.js` | ルール・物理・AI（DOMなし。`GolfEngine`、Node・Worker 兼用） |
| `golf/holes.js` | 54ホールのデータ（`GolfHoles`、`golf/tools/gen_holes.js` で生成。手で直さない） |
| `golf/worker.js` | AIの思考 |
| `golf/tools/gen_holes.js` | ホールの生成と価値反復（パー・AIの価値場）。`node golf/tools/gen_holes.js [--only=city,moon] [--threads=2]` |
| `golf/tools/bench.js` | AIレベルの打数（パー比）。`node golf/tools/bench.js 1,5,10,15,20 2 hills,links` |
| `atlas/models/golf.js` | ヘックスタイルの3D（`Table3D.golf.build(h)`）、小物、ボール、アイテム、コース専用の景色（`scenery`）、ポータルの展示（`MODELS.golf`：選んだコースの最初のパー3） |
| `atlas/games/golf.js` | 3D卓での対局・ステージ・カード（`Atlas3D.golf`） |
| `atlas/games/golf-i18n.js` | ja/en 以外の12言語（ゲーム `GOLF_TX`・ルールコース `GOLF_RULES_TX`） |
| `atlas/rules/golf.js` | ルールコース（案内役：モグラのグリンモ `images/atlas/av/mole-1.webp`、8ページ・課題4つ） |

- 台帳：`shared/atlas.js` GAMES（`original`・`alpha`・`only3d`、store `aicoding-golf-stages`）、READ（ステージの★・レート戦・ルール）。トップ `index.html`（`tg.*` 14言語、`images/golf.webp`、`images/icons/golf.svg`）。更新情報1行。
- ポータル：`atlas/lazy.js`、`tables3d.js` の BOARDS `golf`（＝コース。`atlas-golf-look`）と盤名14言語、`table3d.js` の NO_PAN と `Table3D.solo` の公開、`app.js`（R3・OWN_LV・RT_NO_ONLINE、タブ名を `ad.tabName` で差し替え可能に）、`gamelist*.js`、`i18n.js` の `about.golf`、`icons3d.js` の `golf`（`images/atlas/golf.webp`）、`atlas/img/board-golf-<course>.webp`、`atlas/shots/golf.webp`。

## 盤（タイル）
- 平らな頂点の六角形（flat-top、axial q,r）。半径7cm（上下の幅12.1cm）。ティーが手前(+y)、グリーンが奥(−y)。
- タイルの種類：T ティー、F フェアウェイ、R ラフ、G グリーン、B バンカー、W 水、X 木立（木・サボテン）、V 谷（OB）、A 道路、S 歩道、H 建物／機械、M 鉄板、C ベルトコンベア、K バンパー、L 酸、P ワープ管、D・N 月の砂、O クレーター、E ドーム、Y 岩。
- **高さ**：1段2.4cm（側面に積み重ねの継ぎ目）。`ex.u` のスロープは次の段へ登れる。0.55cm を超える段差は壁（跳ね返る）、下りは落ちる。建物は3段（7.2cm）の壁で、屋根に乗るとOB。
- 傾斜の矢印（`ex.a`、写真の厚紙タイルと同じ表現）は弱い押し、コンベアは強い押し。

## コース（6×9＝54ホール）
グリーンヒルズ（池・木立・段差）／シーサイドリンクス（海・砂丘・強風）／レッドキャニオン（岩の段・谷・サボテン）／ダウンタウン（道路・ビルの壁・噴水・屋上へのスロープ）／ギアワークス工場（鉄板・コンベア・バンパー・酸・ワープ）／ルナベース（重力0.6・クレーター・ドーム）。各コース9ホール、パー3〜5。

## 物理（`simulate`、1/240秒刻み・60fpsの記録）
- ショット（ロフト40°、全力で平地キャリー50cm）とパター（転がり）。風はショットの飛行中だけ。木立は樹冠が受け止めて落とす。水・酸＝池ポチャ、盤外・谷・屋根＝OB：どちらも1打罰で打った場所へ戻す。
- カップ：半径1.9cm、転がりは速さ42cm/s未満（中心ほど甘い）で入る。速いとカップのふちで曲がる。空中からの直接は遅いときだけ。
- ギブアップはパーの2倍。

## ルールと流れ
- ストロークプレー。ティーは前のホールの成績順（オナー）、その後は**カップから遠い人から**。ボール同士は当たらない。
- アイテム（ルール「アイテムあり」が既定）：ホールごとに3つのカプセル（位置はホールIDから決まる）。ボールが通ると拾い、取られたら消える。スキルは2つまで（パワー1.5倍／スピン／無風／マグネット／ゴースト／フロート／予知）。ボールのそばのボタンで使う。
- カードのサイズ＝ルール×100＋ホール数（1・3・9。3は9ホールから連続3ホールをランダム）。コースは盤の列で選ぶ。

## モード
- 対戦：AI Lv.1〜20／二人で対戦（相手の一番上）、先後。
- レート戦：AI、コースはランダム、3ホール。
- **ステージ**（パズルタブ、タブ名「ステージ」）：54ホールそれぞれを1人で。★＝パー以内、★★＝−1、★★★＝−2。記録 `aicoding-golf-stages`（ホールID→ベスト打数）。
- ルールコース8ページ（引っぱって打つ→パター→高さ→池とOB（お手本）→アイテム→パーと風→あそびかた）。課題は狙いが9°以内なら少し助ける。

## AI
- 価値場 V（ホールの各タイル中心とグリーンの細かい点から、打ち切るまでの打数の期待値）を生成時に価値反復で求め、`holes.js` に入れる。パー＝round(V(ティー)+0.8)。
- 思考：候補（全周の角度×強さ×クラブ＋カップ方向の細かい扇）をシミュレーションして V で評価、上位を自分の手のぶれでサンプルして選ぶ。持っているスキルは、使うと得なときだけ使う。
- 手のぶれと読みの量がレベルで変わる。ベンチ（hills/links/canyon、2周）：Lv.1 +1.8／Lv.5 +1.0／Lv.10 +0.2／Lv.15 −0.5／Lv.20 −1.0（1ホールあたりのパー比）。1手 最長約0.2秒。

## 画面
- 既定は**コースの景色**（空・地面・地平線をコースごとに。部屋は隠す＝`Table3D.solo`）。左下ボタンで「テーブル（部屋の卓）」に切り替え（`atlas-golf-scene`）。他に「全体を見る」「視点（斜め／真上）」（`atlas-golf-view`）。右下に風。
- 横長の画面は盤を90°回して左（ティー）→右（グリーン）。カメラは狙い中はボールと前方、打球中はボールを追う。
- HUD：両者のパー比と打数、中央にホール・パー・残り距離。スマホは名前・打数を省き、ボールは1.4倍で描く。
- 初回に操作説明カード（「もう表示しない」＝`atlas-golf-howto`）。

## 名前
- 2026-12-04 に「テーブルゴルフ」から改名。ja フリックリンクス / en ほか Flick Links / zh 弹指林克斯 / zh-TW 彈指林克斯 / ko 플릭 링크스 / ru Флик-Линкс / hi फ़्लिक लिंक्स / ar فليك لينكس。

## オンライン対戦（2026-12-04）
- `atlas/online3d.js` の共通の仕組み（キャロム・クロキノールと同じ）。DBは `konane-multiplay` の `golf/`（`claude/online-security-setup.md` 0.0.3。ルールを貼るまで「準備中」）。
- 種類：`h3`（3ホール）・`h9`（9ホール、1コース全部）。コースと開始ホールは対局IDのハッシュで決め、両者で同じ。アイテムは常にあり。
- 1打の書き込み：`{x, ang, v}`（x = パター 10 ＋ スキル番号 1〜7、v = 強さ×100）と、打った後の試合状態 `{m}`。打った側が結果を決め、相手は同じショットを再生して `m` を受け取る。`m` は同じホール列・確定した打数が変わらない等を確認し、おかしければ異議（dispute）。
- 手番の持ち時間は共通の時計（HUD に残り秒）。ホール間のスコアカードは自動で閉じる。終局は打数の少ない方の勝ち（同数は引き分け）。

## アトラモ（AIのボス、2026-12-04）
`atlas/npc/roster.js` の `BOSSES.golf`（`LEVELS.golf = 20`）、称号とまめちしきは `atlas/npc/t/<lang>.js`（14言語）、3Dは `atlas/avatars/sp-boss.js`、画像は `images/atlas/av/boss-golf-<n>-<tier>.webp`（`atlas/tools/bosses.html` で描画→256px）。体そのものにコースとゴルフの意匠を入れる。
| Lv | 名前 | 動物・意匠 |
|---|---|---|
| 1–3 | ディンプメェ（Dimplamb） | ひつじ。毛並みがゴルフボール（`golfwool`）、サンバイザー（`visor`）、パター |
| 4–6 | キャディピョン（Caddybun） | うさぎのキャディ。おなかにグリーンのヘックスタイル（`hexturf`）、ゴルフキャップ（`golfcap`）、アイアン |
| 7–9 | ガスティガル（Gustygull） | かもめ（シーサイドリンクス）。頭にピンフラッグ（`golfpin`）、おなかにリンクスのタイル（`turf: 'links'`） |
| 10–12 | キャニヤギ（Canyoat） | やぎ（レッドキャニオン）。積み重なった岩のタイル（`hexstack`） |
| 13–15 | ルーフィニャ（Rooflinx） | 街のねこ（ダウンタウン）。ディンプルのあるゴルフボールのおなか（`golfbelly`） |
| 16–18 | ギアビバー（Gearbeaver） | ビーバー（ギアワークス工場）。歯車の鉄板タイル（`gearhex`）、ヘルメット（`hardhat`） |
| 19–20 | シェパルーナ（Shepaluna、UR） | 体がまるごとゴルフボールのシェパード犬の宇宙飛行士（`gf: 'astro'`）。1971年に月でゴルフをしたアラン・シェパードがモチーフ |
- まめちしき：1764年オールドコースの18ホール化／「パー」の語源（1870年）／1971年2月6日アポロ14号の月面ゴルフ／1867年セント・アンドリュースの「ヒマラヤ」（ミニゴルフの元祖とされる）。

## ヒストリア（2026-12-04）
- `atlas/historia/s/golf.json`・`atlas/historia/<lang>/golf.json`（14言語）。案内役はグリンモ（`av/mole-1`）。ゲーム名は本文でほぼ出さず、ゴルフの歴史が中心。
- 章：つかみ（1ラウンド18ホール）／起源（地図：リース1744→セント・アンドルーズ1764→プレストウィック1860→神戸1903→パインハースト1910年代末→ルックアウト山1927）／年表／盤の図／小さなゴルフの仲間（ヒマラヤ・シスル・ドゥー・トム・サム・ゴルフ・Thinking Man's Golf・Doshboardgolf）／数字／知ってた？／おわり。
- 図は historia.js の `golf` 型：平らな頂点のヘックスで1ホール（`rows` 上＝グリーン→下＝ティー、列ずらし。T ティー・F フェアウェイ・R ラフ・G グリーン・B バンカー・W 水・X 木立、`cup`・`ball`＝[列,行]、`arrows`）。
- 地図（`atlas/mapdata.js` の `golf`、発祥＝セント・アンドルーズ）。トップの「今日のゲーム」用に `hist.golf`（i18n.js）。
- 出典：St Andrews Links「18ホール250周年」（1764年10月4日、22→18）／Wikipedia「History of golf」（1457年の禁令、1744年リースの規則、1903年神戸）・「St Andrews Ladies' Putting Club」・「Par (score)」（1870年、A. H. Doleman）・「The Open Championship」（1860年、8人）・「Garnet Carter」（1927年の特許）・「Kobe Golf Club」／Guinness World Records「Oldest miniature golf course」（1867年）／NCpedia・NC文化資源局ブログ（Thistle Dhu、1916〜19年）／Smithsonian（1930年8月に約2万5000か所）／National Geographic（ミニゴルフの歴史）／Golf Monthly（カップ4.25インチ、1891年、マッセルバラ）／Noble Knight（3M Thinking Man's Golf 1966）／Dice Tower（Doshboardgolf 2015、ヘックス・12方向）。

## 未対応（今後）
- なし（2026-12-04 時点）。
