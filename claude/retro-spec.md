# BITBOX CONSOLE（arcade/retro/）仕様 — ファミコン版・メガドライブ版ROMのプレイヤー

BITBOX ARCADE のゲームを実機用ROM（ファミコン .nes／メガドライブ .bin）にしたものを、ブラウザでそのまま遊べて、ROMもダウンロードできるページ。

## 1. 構成
- `arcade/retro/index.html`：`?g=<id>` なしは一覧（ロビー）、ありはプレイヤー。
- 「あそぶ」で一発でゲームが始まる（こあ 2026-12-11、タイトルカードなし）。ROMを読み終えたら即起動、中断データ（`retro-auto-<id>`）があればその続きから。手動セーブからの再開はポーズメニュー。「やめる」はロビーへ戻る。
- `arcade/retro/games.js`（`RETRO_GAMES`）：id・sys（`nes`/`md`）・ROMのURL（各ゲームのフォルダのROM。例 `../famicom/mochi/pettantan.nes`、`../megadrive/mochi/pettantan.bin`）・タッチボタン（`pad`/`small`）。ROMが無い（HEADが404）間は「ROMは準備中です」。
- `arcade/retro/nes/nes.js`（`RetroNES`）：このサイトで書いたファミコンのエミュレータ（他のエミュレータのコードなし、nesdev の資料から）。CPU はバスアクセスごとに PPU 3ドット・APU 1サイクル進める。PPU はドット単位の背景パイプライン、APU は5ch＋DMC DMA、マッパー 0/1/2/3/4/7 と VRC6（24/26、拡張音源2パルス＋ノコギリ、スキャンライン/サイクルIRQ）。パレットは NTSC 信号（YIQ）から合成。VRC6 の音量バランスは bitbox の chip-worklet.js と同じ。
- `arcade/retro/md/mdcore.wasm`：mdcore（MIT、GPL・非商用条項のないメガドライブコア）を upstream の build.sh でそのままビルド（`arcade/retro/md/README.md` に commit）。`arcade/retro/md.js` が wasm の md_* を直接呼ぶ。
- `arcade/retro/audio-worklet.js`：リングバッファ。残量を返し、ページ側でサンプル数を ±0.6% 以内で調整して遅延を一定に保つ。
- `arcade/retro/i18n.js`：14言語。

## 2. 表示（こあ 2026-12-11）
- ドットバイドットではなく常に **4:3**。ファミコンはテレビと同じく上下8ラインを隠した 256×224、メガドラは 320(256)×224 を4:3に。sharp-bilinear（整数倍で最近傍→なめらかに縮小）。
- **スキャンライン ON/OFF**（オプション、既定ON）。行の高さが2px以上のときだけ描く。
- F キーでフルスクリーン（ヘッダーは上端にマウスを寄せると出る）。

## 3. 遅延（こあ 2026-12-11「ビシっと遅れないように」）
- 入力は毎フレームの直前に読む（キー・パッド・タッチ）。フレーム間の短いタップも1フレームは押したことにする。
- 画面のリフレッシュが約60Hzなら1リフレッシュ＝1フレームに固定（ずれは音のレート調整で吸収）、それ以外は時間で回す。canvas は desynchronized。
- 先読み（run-ahead、オプション「遅延をさらに減らす」既定ON）：本フレームを回して音を取り、その状態を保存→同じ入力でもう1フレーム回して表示→戻す。ゲーム本来より1フレーム早く反応が見える。端末が遅い（1フレーム5.5ms以上）ときは自動で切る。ファミコンは `snap()/unsnap()`（全状態のコピー、約0.03ms）、メガドラは md_state_save/load。

## 4. 操作
- ファミコン：十字＝矢印/WASD、A＝Z・Space・K、B＝X・C・J、START＝Enter、SELECT＝Shift・Backspace。
- メガドラ：A＝Z・A、B＝X・S・Space、C＝C・D、X/Y/Z＝Q/W/E、START＝Enter、MODE＝Shift（6ボタン有効）。
- ゲームパッド（標準配置）：ファミコンは下/左＝B・右/上＝A、メガドラは左＝A・下＝B・右＝C。Home ボタンでメニュー。
  - ゲームごとに games.js の `padFace` で原作アーケードの配置にできる。ぺったんたん！ファミコン版は BITBOX ARCADE と同じく A・B（下・右）＝ジャンプ（ファミコンのA）、X・Y（左・上）と RB/RT＝うちわ（ファミコンのB）（こあ 2026-12-11）。操作の一覧に「パッド」の行で出す。
- 操作方法はヘッダーの本アイコン（または H キー）で開く「あそびかた」カード（こあ 2026-12-11）。開いている間ゲームは止まり、「とじる」/Esc/H で再開。PCはキー表、タッチ端末は画面ボタンの表。タイトル・ポーズのカードには操作表を出さない。
- Esc / P でポーズメニュー（つづける・セーブから再開（あれば）・セーブ（PCのみ）・リセット・やめる）。タッチ端末は十字キー＋ゲームの pad ボタン＋SELECT/START。

## 5. セーブ
- ゲーム内のバッテリーセーブ（ハイスコア等）：localStorage `retro-sram-<id>`（約1秒ごと・やめる時・ページを離れる時）。
- 途中セーブ（共通ルール、shared/gamesave.js）：`retro-save-<id>`（セーブ／やめる時の確認）、ページを離れた時は `retro-auto-<id>`（「中断したところから」）。中身はエミュレータの状態。
