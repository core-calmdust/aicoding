# アトラモ（ボス・案内役）を「ゲームの道具そのものの体」に作り直す手順（1ゲーム分、2026-12-05）

お手本はフリックリンクス（golf）：`atlas/avatars/boss/golf.js`・`atlas/npc/v/<lang>/golf.js`・`claude/golf-spec.md` の「アトラモ」節。
方針（ユーザー指示 2026-12-04〜05）：動物にゲームの小物を付けるのではなく、**体そのものがゲームの道具・場所**（麻雀のクジャクパイ、ゴルフのティー・スコアカード・ピン…）。7体が別々の要素を表し、Lv が上がるほど強そう・豪華に（N＝素の姿、R＝帽子や道具、SR＝衣装、SSR/UR＝金と星）。最上位は史実・文化のモチーフ。7体それぞれに専用の口調（14言語）。ルールの案内役も体そのものがゲームの場所（グリンモ＝生きたパッティンググリーン）。名前は addendum「アトラモの名前（規定）」の造語。

## 0. 前提
- 最新 main から作業ブランチ。ローカルサーバー：リポジトリのルートで `python3 -m http.server <ポート>`。
- ブラウザ（playwright）は同時に1つだけ。`tools/boss-render.js` は1つ開いて閉じる。
- ボスの数と順番（`boss-<game>-<n>` の番号）は変えない。持っているアバターがそのまま新しい姿になる。数を変えるときは addendum の規定どおり BOSSES の最後に足す。

## 1. 体のファイル `atlas/avatars/boss/<game>.js`（ゲームごと、共有ファイルを触らない）
```js
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn, mjT } = AtlasBoss3D.kit;
  function body(sp, tier) {            // sp.m = roster の spec、sp.rank = 0〜1（強さの順）、tier 0 N / 1 R / 2 SR / 3 SSR・UR
    const m = sp.m, k = m.body, L = tier >= 3, g = new T.Group();
    // k ごとに体を作る（golf.js の gfBody を参考に）。顔は face(g, 面の関数, {...})、最後に
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, 2.1, .1, 0];
    return alive(g, eyes);
  }
  AtlasBoss3D.body('<game>', body);
  AtlasBoss3D.guide('<案内役のid>', '<game>', { body: '<種類>', c: [0x…, 0x…, 0x…] });   // ルールの案内役（あれば）
})();
```
- roster（`atlas/npc/roster.js` の `BOSSES.<game>`）の各ボスの spec を `{ body: '<種類>', c: [主色, 第2色, アクセント], hc: [...], cape: ... }` にする。`body` がある game は、`atlas/avatars/sp-boss.js` がツールのページ（`atlas/tools/bosses.html`・`icons.html`）で `boss/<game>.js` を自動で読み込む（ページに足す作業は不要）。
- 共通部品は `AtlasBoss3D.kit`（`sp-boss.js` の末尾で一覧）。ゲーム専用の帽子・持ち物を足すなら、自分のファイルの中で `HATS.xxx = …` / `PROPS.xxx = …`（名前はゲーム名を前につけて衝突を避ける）。
- 段階の目安：R で帽子・道具、SR で衣装（R と並べて違いがはっきり見えること）、SSR/UR は金（`goldM()`）と星（golf.js の `gfStars`）。最上位（`sp.rank >= .99`）は UR らしく。
- 段階の表し方（2026-12-05 方針変更、4担当共通）：共通のマント・光輪・台座で表すと後付けに見えるので、**体（ゲームの道具）そのものの格上げ**で表す。N＝普段使いの素材 → R＝付属品が増える／職人の品（象嵌・彫り・縁取り、駒や模様が増える）→ SR＝素材の格上げと形の発展（漆・磁器・真鍮・銀・ファイアンス、記念版・王侯の特注品）→ SSR/UR＝宝物の格（深い金・宝石・螺鈿・水晶。元の模様は残す）。縮小表示（40〜48px）で4段が見分けられること。
  - 担当A の8ゲーム（domino・diamond・carrom・crokinole・peg・goose・ludo・ur）の作り：各ファイルの先頭で `goldM` を深い金に差し替え（kit の goldM は淡い）、`LAC(hex)`（漆の艶）・`BRASS()`・`NACRE()`（螺鈿）を定義。体の主な素材を `L ? goldM() : R2 ? LAC(..)/BRASS() : 元の素材` に。平らな面には `ladder(g, tier, p, w, h)`（R 骨の象嵌の縁 → SR 真鍮の縁 → SSR/UR 金の縁と宝石、kit.bezel を使う）。アクセント色 AC は SSR/UR で宝石（gemM）。
  - SSR/UR の飾り：`kit.tierUp(g, tier, { motif, n, arc, ring: false, dais: 0 })` で、頭の後ろの弧にそのゲームのモチーフ（ドミノ＝金の牌、ダイヤモンド＝金の玉と六芒星、キャロム＝金のコマと赤いクイーン、クロキノール＝金のカエデ、ペグ＝金の玉とペグ、ガチョウ＝金の羽根、ルドー＝4色の星、ウル＝ロゼット）だけを並べる。共通の金の輪と台座は使わない（tierUp の既定はそのまま。ring・dais・arc・sparkle の指定で外せる）。
- 既存の体を `sp-boss.js` に持っているゲーム（domino の `dmTileBody`、diamond の `dmMarble`、riichi・gbmj の麻雀部品、cube4 の `cube*` の ex）は、そのゲームの担当が自分の `boss/<game>.js` に移し、`sp-boss.js` からその部分だけを消す（ほかのゲームの部分に触らない）。

## 2. 画像の書き出し
```
node tools/boss-render.js <game>                 # images/atlas/av/boss-<game>-<n>-<0..3>.webp（256px）を全部
node tools/boss-render.js <game> --png /tmp/x    # 640px の PNG だけ（確認用、webp は触らない）
node tools/boss-render.js --id <案内役id>-1      # 案内役など1枚（--png も可）
```
- 並べて確認：N・R・SR・SSR/UR の4段×全員を1枚に並べ、ゴルフ（boss-golf-*）と見比べる。体がゲームの道具に見えるか、7体が別の要素か、段階の差、絵の崩れ（はみ出し・面の破れ・顔が埋もれる）を見る。
- 画像を描き直したら roster の `AtlasNPC.REV.<game>.av` を新しい値（例 `'r1'`→`'r2'`）にする（`…webp?v=` が変わり、古い絵がキャッシュに残らない）。

## 3. セリフ（専用口調、14言語）
- roster の各ボスの `v` を `<game>1`〜`<game>7` にする（共通の口調 sleepy などは使わない）。
- `atlas/npc/v/<lang>/<game>.js`（14言語：ja en zh zh-TW ko es fr pt de ru tr id hi ar）：
```js
/* <ゲーム名>のボス7体の専用口調 — ja */
AtlasNPC.gameVoice('ja', '<game>', {
    <game>1: {"greet": [..2..], "lead": [..2..], "even": [..1..], "behind": [..2..], "losing": [..1..], "gain": [..1..], "slip": [..1..], "win": [..1..], "lose": [..1..], "draw": [..1..]},
    …
});
```
  各ボス13行（golf と同じ場面と本数）。`{me}` は自分の名前。「指す」「打つ」「対局」などそのゲームに合わない言葉は使わない（addendum）。各言語で同じ並び・同じ本数（言語切替で同じ番号の行に差し替わる）。アラビア語は右から左で読める文に。
- 読み込みは自動（`npc.js` の `ensure(lang, game)` が `t/<lang>.js` のあとに読む）。直したら roster の `AtlasNPC.REV.<game>.v` を1上げる。
- 称号（`bosses.<game>`）とまめちしき（`trivia.<game>`、確実な事実だけ）は従来どおり `atlas/npc/t/<lang>.js` の**そのゲームの1行だけ**を書き換える（ほかの行に触らない）。追加のまめちしきは `t3/`・`t4/` の同じゲームの行。

## 4. 名前
- addendum「アトラモの名前（規定）」の造語。roster の `'ja|en|zh|zh-TW|ko|ru|hi|ar'`（es fr pt de id tr は en）。ユーザーが承認済みの名前（例：チャトラジの5体）は残して体だけ替える。
- 名前を変えたら、案内役の名前・台詞（`atlas/rules/<game>.js` の各言語の `name`）、ヒストリア、spec の記述も合わせる。

## 5. ルールの案内役
- 新しい案内役は `boss/<game>.js` の `AtlasBoss3D.guide()` で作り、`node tools/boss-render.js --id <id>-1` で `images/atlas/av/<id>-1.webp` を書き出す。
- ルールコース：`atlas/rules/<game>.js` の画像の指定（例 `const GUIDE = '../images/atlas/av/greenmo-1.webp'`）と各言語の `name`・自己紹介の台詞。`atlas/lazy.js` の `rules/<game>.js?v=` を上げる。
- ヒストリア：`atlas/historia.js` の `GUIDE` の表のそのゲームの値（`'av/<id>-1'`）、`atlas/index.html` の `historia.js?v=` を上げる。
- ※ `atlas/lazy.js` と `atlas/historia.js` の表・`atlas/index.html` は全員が触る1行なので、**最後の登録 PR（最新 main から短命ブランチ）でまとめて**変える。

## 6. spec
- `claude/<game>-spec.md` の「アトラモ」節を golf-spec.md の形で書き直す（7体の表：Lv・名前・体・段階、口調、モチーフ、案内役、ファイルの場所）。

## 7. 確認
1. `node --check` を全ファイル（`boss/<game>.js`、`v/*/<game>.js`、`t/*.js`）。
2. 画像の一覧（N〜UR×全員）を目で確認し、ゴルフと並べて見劣りしないこと。
3. ポータルで：AI戦のレベル表（各帯のボスの見出し・絵・名前・称号、勝ったときのレア度）、AI戦で吹き出しが新しい口調で出る（`AtlasNPC.ensure('ja', '<game>')` のあと `AtlasNPC.T.ja.voice.<game>1` があるか）、言語を切り替えても出る、プロフ／きせかえでそのボスと話すと専用口調。
4. ルールコースとヒストリアで新しい案内役の絵と名前。
5. ほかのゲームのボスの絵が変わっていないこと（`git status` で自分のゲームの画像だけ）。

## 8. キャッシュ番号のまとめ
| 変えたもの | 上げる番号 |
|---|---|
| `boss/<game>.js`（体） | なし（ツールでしか読まない）。画像を書き直したら `REV.<game>.av` |
| `v/<lang>/<game>.js`（口調） | `REV.<game>.v` |
| `roster.js` | `atlas/index.html` の `npc/roster.js?v=`（登録 PR で） |
| `t/<lang>.js`・`t3/`・`t4/` | `atlas/npc/npc.js` の `V`、`atlas/index.html` の `npc/npc.js?v=`（登録 PR で） |
| `rules/<game>.js` | `atlas/lazy.js` の `rules/<game>.js?v=`（登録 PR で） |
| `historia.js` | `atlas/index.html` の `historia.js?v=`（登録 PR で） |

## 9. 短いレベル帯（参考）
- ボスがレベル3つより短い間隔で替わるゲームは `AtlasNPC.BANDS[game]`（各ボスのレベル数、合計＝人が遊ぶレベル数）。2レベルの帯は1つ目で N、2つ目で R と SR、1レベルの帯は N・R・SR を一度に（`AtlasNPC.grants`）。いまは cube4 `[2,2,2,2,2,1,1]`・diamond `[3,3,3,3,2,2,2,2]`。
- 博物館の遊べる盤（`atlas/museum/gallery.js`）のレベル表は3つごとの見出しのままなので、博物館のゲームに BANDS を付けるときは `gallery.js` も `AtlasNPC.head` に変える。
