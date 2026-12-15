# PENGUIN SLIDER / ペンギン・スライダー（bitbox/games/penguin/、YOKO 640×480）仕様

BITBOX の 640×480 基板の擬似3D作品（こあ 2026-12-15「1、2、5、7、10で」の5番、「ディティールは極めて高くAAAクラスのアーケードゲームとして」）。
METEOR SURF が「わかりにくい」でボツになった反省から、**操作の直感性を最優先**（曲がる・跳ぶ・ダッシュの3つだけ、最初の面は易しめ）。

## 1. ひとことで

コロニーいちばんの寝ぼすけペンギン、ピーノ（赤いマフラー・額に真鍮のゴーグル）が、春の「海へのすべり降り」に寝坊。氷河が崩れて雪崩が峡谷に流れこみ、
ピーノは腹ばいで氷の峡谷を海まで滑り降りる。魚を集め（ダッシュの燃料）、クレバスを跳び、雪崩に追いつかれないように逃げきる。

- 画面：道（コース）空間の擬似3D（render.js、地面の帯＋氷の壁＋小物のスプライトを奥から）。カメラはピーノの後ろ上（CAM_BACK 4.4・CAM_UP 1.9）。
- ファイル：i18n.js（14言語）・jpfont.js（生成、tools/bitbox-jpfont.py … penguin）・art.js（パレット BP・ピーノの絵）・world.js（コース5本・練習場）・
  props.js（小物）・sky.js（空：昼・洞窟・オーロラ・吹雪・夕焼け）・render.js・faces.js（物語の顔）・music.js・game.js・screens.js・tut.js・select.js・
  cab/（筐体の印刷物）。
- 登場：ピーノ（主人公）、ノルダばあちゃん（長老、苔色とクリームの編みショール・丸眼鏡・杖）、カイ（見張りのアホウドリ、水兵帽・肩かけかばん）。
  キャラの絵は仮（こあ方針：あとで GPT で詰める）。

## 2. 操作・手触り（game.js の T）

- レバー左右：曲がる（STEER 0.17・SACC 0.019、氷の上は SICE で滑る、空中は AIRC の割合）。カーブは外へ引かれる（PULL）。
- ↑：加速（VTUCK）、↓：ブレーキ（VBRAKE）。
- A（Z/Space）：地上でジャンプ（JUMP 0.235）。ジャンプ台の縁なら大ジャンプ（LIP）。空中で A＝宙返り（FLIP 26フレーム、着地で 1回1000・2回3000・3回6000・4回10000）。
  縁を過ぎても COYOTE 7フレームは跳べる。
- B（X）：ダッシュ（DASH 64フレーム、魚メーター DCOST 34 を使う、VDASH 0.20）。魚 FISHM 7・金の魚 GOLDM 30・宙返り1回 12 でたまる。
- 魚：100×連続数（最大×10、CHAIN 100フレームで切れる）、金の魚 1000×連続数。アザラシに乗ると高くはねて 300点。
- 当たり（岩・氷のトゲ・セイウチ・雪玉・落ちてくる氷）：転がる（HIT）、その後点滅（INV）。クレバスに落ちると FALL フレームのロス。
- 雪崩：コースごとの av {gap0 初めの間合い, v 速さ, band}（world.js STAGES）。間合いが band×M.gap を超えると引き寄せられる（(gap−band)×0.01）。
  追いつかれると CAUGHT（残機−1）。チェックポイントを抜けると 16×M.gap 引きはなす（GATE SHUT）。
  - 2026-12-15：初めは雪崩が一度も迫らなかった（最小間合い 33〜79）→ band と引き寄せを入れ、v を summit .300 → falls .340 に。
    自動操縦で2回落ちると NORMAL 1面は最小 34、5面は捕まる。EASY は安全、HARD は4・5面で捕まる。
- コースクリアのボーナス：雪崩とのへだたり 1mごと 100（gap×2 m）・魚ぜんぶ 10000・ノーミス 5000。10万点ごと（BB.ext）に +1羽。

## 3. コース・モード・記録

- コース：1 SNOWCAP SUMMIT（朝）・2 CRYSTAL CAVERN（氷河の中）・3 AURORA GORGE（夜、橋）・4 BLIZZARD PASS（吹雪）・5 GLACIER FALLS（夕焼け、最後に海へ大ジャンプ）。
- EASY（雪崩 0.92・間合い 1.25・ジャンプの合図）／NORMAL／HARD（1.06・0.85・コンティニュー1回）／TRAINING（練習場 PRACTICE SLOPE の周回）。
  select.js：ゲレンデの標識（緑の丸・青の四角・黒のダイヤ・旗）、既定は NORMAL。
- スコア表はモードごと（RECKEY penguin-<mode>）。途中セーブは play・intro のとき（canSave）、saveLabel は COURSE n。
- チュートリアル6レッスン（tut.js）：魚6匹・クレバス2つ・加速90フレーム・ダッシュ2回・宙返り1回・岩をよけて通過。

## 4. 画面（screens.js）

タイトル（コースを滑る背景、PENGUIN 氷色／SLIDER 赤のロゴ）・物語4場面（コロニー→ノルダと亀裂→カイと雪崩→ピーノ出発）・コース紹介（地図・3-2-1）・
クリア集計（ランクの旗 S/A/B/C）・コンティニュー（氷づけのピーノ）・ゲームオーバー・ネーム入力・エンディング4場面・キャスト・スコア（FASTEST BELLIES）。

## 5. 音（music.js）

ほうき急便の道具（gen/arps/accomp/guide/bassline/harmony/piece）を流用した VRC6 風の曲。title D・story・select・st0 G・st1 Em・st2 Bm（ギャロップ）・
st3 Dm・st4 A・train・intro・clear・splash・caught・cont・over・entry・ending。効果音 32種。検査：node tools/bitbox-music-check.js penguin。

## 8. 筐体の印刷物（cab/）

- 世界観：極地の夕暮れにオーロラ、氷の峡谷へ流れこむ雪崩。パネルの枠はピーノのマフラーの編み目（knit）、値段はリフト券（ticket）、紋章 SUMMIT COLONY。
- cab/art.js（window.PENGUIN_ART）：腹ばいのピーノ（slide）・立ち姿（stand：wave/cheer/マフラーの色違いでコロニーの仲間）・ノルダ・カイ・魚・金の魚・
  岩・アザラシ・セイウチ・雪玉・ジャンプ台・クレバス・つらら・レバー・ボタン・メダル。
- cab/cabinet.js（window.PENGUIN_CAB）：TX 14言語、カード L＝あそびかた・操作・¥100、R＝コロニーのなかま・コースにあるもの・得点。marquee・side・panel。
- フォント：python3 tools/bitbox-cabfont.py DelaGothicOne-Regular.ttf MPLUSRounded1c-ExtraBold.ttf penguin（TX を変えたら作り直す）。
- 下見：cab/_cab.html?l=ja&v=cards|big|other。筐体の色は js/cabinet3d.js の penguin（氷河の青・マフラーの赤・金の魚のボール）。
