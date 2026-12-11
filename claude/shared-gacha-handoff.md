# ひとふでライン（担当K）への引き継ぎ：共通キャラ図鑑の使い方

2026-12 のユーザー決定で、まいにち数独・さんすうクロス・ひとふでラインのキャラは**1つの図鑑**（`shared/chars/`）になった。ひとふでラインの独自キャラは作らず、ガチャ・図鑑・アイコンはこの図鑑を使ってほしい。仕様の正は `claude/shared-chars-spec.md`。

## 読み込む
```html
<script src="../shared/chars/roster.js?v=1"></script>
<script src="../shared/chars/i18n.js?v=1"></script>
<script src="../shared/chars/chars.js?v=2"></script>
```
（`?v=` は main の最新に合わせる。`puzzle/hitofude/app.js` より前に置く）

## 持ち物とコイン（まいにち数独の保存には書かない）
```js
const SC = window.SharedChars;
const W = SC.view();            // { pts, ch: { index: 枚数 }, icon: index|-1, name, sudoku, mig }
// コイン：台帳に書く（さんすうクロスの meta.js と同じ）
SC.writeLedger(L => { L.earn = (L.earn | 0) + n; });                 // 稼いだ
SC.writeLedger(L => { L.spend = (L.spend | 0) + cost; L.refund = (L.refund | 0) + dup; });   // ガチャ
SC.grant([i1, i2, …]);          // 引いたキャラを1枚ずつ足す（index の配列）
SC.setIcon(i);                  // アイコンを選んだ（3作共通）
```
- 抽選の枠：`SC.pool('N'|'R'|'SR'|'SSR'|'UR')`（SP と図鑑から外したキャラを除く）。確率・10回の SR 以上確定・値段・かぶりの払い戻しは、まいにち数独と同じ（担当Lの共有の定数ファイルが入っていればそれ）。
- かぶりの判定は `SC.view().ch[i] > 0`。
- 自分の保存（`aicoding-hitofude`）にキャラを持たない。ほかのタブで台帳・数独の保存が変わったら storage イベントで表示を更新する（判定は `SC.isLedgerKey(e.key)`・`e.key === SC.SAVE`。台帳は追記専用＝1回ごとに別のキーなので、`e.key === SC.LEDGER` では拾えない）。
- **値段・払い戻し・報酬・初回10連無料は `shared/gacha-econ.js`（`window.AtlasGachaEcon`）**。使い方は `claude/everyday-sudoku-economy.md`：`GE.COST`・`GE.COST10`・`GE.DUP_REFUND[r]`・`GE.ACH_REW[tier]`・`GE.COMPLETE_REW[r]`・`GE.rankRew(順位)`・`GE.STAMP`・`GE.streakBonus(日数)`、初回10連無料は `GE.free10.available(S)`／`GE.free10.use(S)`（抽選の前に記録して保存）。

## 絵と名前
- `SC.img(i, { bust: true })`：顔の寄り（アイコン・ランキング）。`SC.img(i)`：全身（ガチャの結果・図鑑の詳細）。`SC.silhouette(i)`：持っていないキャラ（CSS `img.sci.sil{filter:brightness(0);opacity:.16}` を入れる）。
- `SC.name(i, lang)`・`SC.title(i, lang)`・`SC.desc(i, lang)`、レア度 `SC.rarity(i)`、総数 `SC.COUNT`（図鑑の分母は SP を除く：`SC.list.filter(d => d.r < 5).length`）。

## ランキング
- 行の `i` は `SC.num(index)`（0〜999、ルールの変更不要）。表示は `SC.img(SC.fromNum(row.i), { bust: true })`（古い番号でも何かのキャラが出る）。

## リニューアルのお知らせ
- 旧キャラの払い戻しは、まいにち数独が自分の保存で1回だけ行う。ひとふでラインは払わない。
- 初めて共通図鑑を使う版を開いたとき、`SC.view().mig`（`{ n, coins, rows, gift }`、n>0 なら払い戻しの対象者）があれば、さんすうクロスと同じお知らせを1回だけ出してよい（文は `SharedCharsI18n.t('mig.mx', lang)` など。見本は `puzzle/mathcross/meta.js` の `migNote`）。

## スキン（2026-12-02 実装済み、shared-chars-spec.md の「スキン」が正）
- `<script src="../shared/skins/skins.js?v=2">` を chars.js の後に読む。ホームの背景の要素（position:fixed の全画面）に `SharedSkins.layer(el, id)` で描く（'' で消す）。着ているスキンは `SC.view().skin`、持っているのは `SC.view().sk`。
- ガチャの画面にタブ「キャラ｜スキン」を置き、スキンは `SharedSkins.openGacha(ctx)`、設定は `SharedSkins.openPicker(ctx)`。ctx の作り方は `puzzle/mathcross/meta.js` の `skinCtx()`（台帳に spend・refund・sk・skin を書く）をそのまま使える。
