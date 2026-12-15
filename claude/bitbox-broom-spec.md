# BROOM EXPRESS / ほうき急便（bitbox/games/broom/、YOKO 640×480）仕様

BITBOX の 640×480 基板の擬似3D作品（こあ 2026-12-15「Bitbox専用筐体（擬似3D）企画…640x480」「2、4、9を作ってください　ディティールは極めて高くAAAクラスのアーケードゲームとして」の2）。games.js では `pre: true`（PRE-ALPHA）。キャラ・曲・見た目はすべてオリジナル。

## 1. ひとことで

ランタン祭りの前の夜、月あかり郵便局の見習い配達魔女ペチカ（相棒の黒ねこスス）が、ほうきで夜の町を低く飛んで小包を配る。光る輪をくぐって時間と魔法をかせぎ、窓に手紙が光る家へ小包を投げる。5地区（HARBOR LIGHTS・LANTERN MARKET・CLOCKWORK SQUARE・SNOWY HILLS・MOONLIT CASTLE）、時間切れでコンティニュー。

- 画面：道（ルート）空間の擬似3D（render.js、Mode7 風の地面＋建物・小物のスプライトを奥から）。カメラはペチカの後ろ上。
- ファイル：i18n.js（14言語）・jpfont.js（生成）・art.js（パレット・絵）・world.js（ルート・地区・練習場）・props.js（小物のスプライト）・render.js・faces.js（会話の顔と場面の絵）・music.js・game.js（飛行・ルール・HUD）・screens.js（タイトル・物語・カード類）・tut.js（チュートリアル）・select.js（モード選択）・cab/（筐体の印刷物）。

## 2. 操作・手触り（game.js の T）

- レバー：上下左右に飛ぶ（慣性つき。STEER/SACC・CLIMB/CACC）。A（Z/Space）：押している間ブースト（魔法 MP を使う、輪で戻る）。B（X/Shift）：小包を投げる。
- 地面すれすれ（高度 LOW 未満）で速くなり、6フレームごとに +10点。
- 配達：手紙の光る家に近づくと、ねらいの輪が縮む。輪が金色（NOW!、セグメント距離 PERFECT 範囲）で投げると PERFECT（3000点・+3秒）、GOOD（1500・+2秒）、OK（700・+1秒）。近すぎ（TOO CLOSE）だとねらえず、家を通り過ぎると MISSED。
- 輪：100×連続数（最大×10）、金の輪 1000×連続数。輪は +0.75秒、金は +2秒、MP も戻る。
- 当たり（カラス・鐘・洗濯ひも・橋・門・木・花火の破裂）：小包を1つ落とす。橋の下・門をくぐると 1000点。風船は割ると 500点。
- 地区クリアのボーナス：ぜんぶ配達 10000・ノーミス 5000・輪ぜんぶ 5000。15万点ごと（BB.ext）に +10秒。
- 残機の代わりに予備の小包（LIVES のディップ＝予備数）。

## 3. モード・記録

- EASY LETTER／NORMAL PARCEL／HARD EXPRESS／TRAINING SCHOOL（select.js、切手の札・ペチカのカーソル・注文伝票・決定で ACCEPTED の判）。難しさは MODES（時間・コンティニュー回数・ロックの広さ・障害の数）。
- スコア表はモードごと（RECKEY broom-<mode>）。途中セーブは play・intro のとき（canSave）、saveLabel は DISTRICT n。
- チュートリアル6レッスン（tut.js、練習場 PRACTICE MEADOW の1周ルート）：輪・ブースト・配達・低空・洗濯ひも・PERFECT。

## 4. 画面

- タイトル（ロゴ BROOM/EXPRESS、日本語ではその下に「ほうき急便」のドット文字）→ キャスト（ON THE ROUTE）→ スコア → デモ（自前のパイロット）。
- 物語4場面・地区開始は封筒から出る配達指示書（消印）・クリアは帳簿と APPROVED の判・時間切れ・コンティニュー（壁時計と窓の空）・GAME OVER（LATE! の判）・エンディング（局長から星のバッジ）・ネーム入力（封筒）。
- 日本語の文は BroomJP（16ドット、`python3 tools/bitbox-jpfont.py broom`。i18n.js の `/* JA */`〜`/* /JA */` の全非ASCII。ブロック内に日本語コメントを書かない）。新しい字を足したら拡大して目で見る。中国語・韓国語等は BB.TF。

## 5. 曲（music.js）

title・story・select・st0〜st4（地区ごと）・train・intro・clear・timeup・cont・over・entry・ending、効果音27。`node tools/bitbox-music-check.js broom` で全声部の長さをそろえる。

## 8. 筐体の印刷物（cab/）

- テーマは航空便：ランタン祭りの夜空、赤青の斜線で縁どった便箋の紙、切手と消印。筐体の色は cabinet3d.js THEMES.broom（夜の紫・ランタンの金・ピンクの玉）。
- cab/art.js（window.BROOM_ART）：SVG の絵。ペチカ（ほうき・スス・小包、手を振る版）、スス、ホーホー局長（手紙を持つ版・にっこり版）、輪・金の輪・小包・手紙・光る窓（ねらいの輪つき）・風船・カラス・鐘・花火・洗濯ひも・提灯・月・レバー・ボタン・星のバッジ。
- cab/cabinet.js（window.BROOM_CAB）：14言語の TX。キャラ名と操作名はゲームの i18n.js（brNPechka 等）から引く。左カード＝ロゴ・満月の町を飛ぶペチカ・航空便のリボンの惹句・あそびかた3つ・そうさ・下に町と局長とスス・料金の切手と消印。右カード＝キャラクター（丸窓のペチカと名札）・ススと局長・コースのもの8つ・得点表。マーキー・側面（満月とペチカ、町並み、MOONLIGHT POST の札）・パネル。
- フォントは `python3 tools/bitbox-cabfont.py DelaGothicOne-Regular.ttf MPLUSRounded1c-ExtraBold.ttf broom`（TX を変えたら作り直す）。下見は cab/_cab.html（?l=ja&v=cards|big|other）。

## 7. 検査

- `node --check` 全ファイル、`node tools/bitbox-music-check.js broom`、Playwright で ?g=broom を開き各画面を描く（BBX・BB.GAMES の broom、G.newGame / startStage / toClear 等）。
