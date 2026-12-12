# BITBOX CONSOLE（arcade/retro/）仕様 — ファミコン版・メガドライブ版ROMのプレイヤー

BITBOX ARCADE のゲームを実機用ROM（ファミコン .nes／メガドライブ .bin）にしたものを、ブラウザでそのまま遊べて、ROMもダウンロードできるページ。

## 1. 構成
- `arcade/retro/index.html`：`?g=<id>` なしは一覧（ロビー）、ありはプレイヤー。
- 「あそぶ」で一発でゲームが始まる（こあ 2026-12-11、タイトルカードなし）。ROMを読み終えたら即起動、中断データ（`retro-auto-<id>`）があればその続きから。手動セーブからの再開はポーズメニュー。「やめる」はロビーへ戻る。
- `arcade/retro/games.js`（`RETRO_GAMES`）：id・sys（`nes`/`md`/`neogeo`）・ROMのURL（各ゲームのフォルダのROM。例 `../famicom/mochi/pettantan.nes`、`../megadrive/mochi/pettantan.bin`）・タッチボタン（`pad`/`small`）。ROMが無い（HEADが404）間は「ROMは準備中です」。
- `arcade/retro/nes/nes.js`（`RetroNES`）：このサイトで書いたファミコンのエミュレータ（他のエミュレータのコードなし、nesdev の資料から）。CPU はバスアクセスごとに PPU 3ドット・APU 1サイクル進める。PPU はドット単位の背景パイプライン、APU は5ch＋DMC DMA、マッパー 0/1/2/3/4/7 と VRC6（24/26、拡張音源2パルス＋ノコギリ、スキャンライン/サイクルIRQ）。パレットは NTSC 信号（YIQ）から合成。VRC6 の音量バランスは bitbox の chip-worklet.js と同じ。
- `arcade/retro/md/mdcore.wasm`：mdcore（MIT、GPL・非商用条項のないメガドライブコア）を upstream の build.sh でそのままビルド（`arcade/retro/md/README.md` に commit）。`arcade/retro/md.js` が wasm の md_* を直接呼ぶ。
- `arcade/retro/ng/ngcore.wasm`＋`ng/nullbios-aes.zip`：NEOGEO（AES）。Geolith（BSD-3）を `tools/ngcore/build.sh` でカートリッジだけの wasm にしたものと、ngdevkit の nullbios（LGPL-3.0、SNK の BIOS は使わない）。`arcade/retro/ng.js`（`RetroNG`）が呼ぶ。出典は `ng/README.md`、ライセンス文は `ng/licenses/`。メモリーカード（2KB）をバッテリーRAMと同じに保存する。音は約55.9kHz を同じ sinc リサンプラで。ROM は `neogeo/mochi/pettantan.neo`（仕様 `claude/neogeo-mochi-spec.md`）。
- `arcade/retro/audio-worklet.js`：リングバッファ。残量を返し、ページ側でサンプル数を ±0.6% 以内で調整して遅延を一定に保つ。
- `arcade/retro/i18n.js`：14言語。

## 2. 表示（こあ 2026-12-11）
- ドットバイドットではなく常に **4:3**。ファミコンはテレビと同じく上下8ラインを隠した 256×224、メガドラは 320(256)×224 を4:3に。sharp-bilinear（整数倍で最近傍→なめらかに縮小）。
- **スキャンライン ON/OFF**（オプション、既定ON）。行の高さが2px以上のときだけ描く。
- **スプライト制限なし**（ファミコンのみ、オプション、既定ON。こあ 2026-12-11）：PPU の「1ラインに8個まで」を外して全部描く（オーバーフローフラグは実機どおり立てる）。ゲームが混雑時に表示順を回すちらつき・消えがなくなる。OFF で実機どおり。`RetroNES(rom, {noSpriteLimit})`／`setSpriteLimit(on)`。
- F キーでフルスクリーン（ヘッダーは上端にマウスを寄せると出る）。

## 3. 遅延（こあ 2026-12-11「ビシっと遅れないように」）
- 入力は毎フレームの直前に読む（キー・パッド・タッチ）。フレーム間の短いタップも1フレームは押したことにする。
- 画面のリフレッシュが約60Hzなら1リフレッシュ＝1フレームに固定（ずれは音のレート調整で吸収）、それ以外は時間で回す。canvas は desynchronized。
  機械のフレームレートが60から0.3%以上ずれる機種（NEOGEO AES 59.599Hz）は、リフレッシュごとに fps/60 フレームを
  積み立てて回す（ときどき同じ絵を2回出す）。音のレート調整は±0.6%までなので、1:1 のままだと音が高く速くなり、
  キューがあふれて捨てられていた（2026-12-12）。
- 先読み（run-ahead、オプション「遅延をさらに減らす」既定ON）：本フレームを回して音を取り、その状態を保存→同じ入力でもう1フレーム回して表示→戻す。ゲーム本来より1フレーム早く反応が見える。端末が遅い（1フレーム5.5ms以上）ときは自動で切る。ファミコンは `snap()/unsnap()`（全状態のコピー、約0.03ms）、メガドラは md_state_save/load。 先読みの1フレームの音は `dropAudio()` で捨て、リサンプラの位置と最後のサンプルを動かさない（`audio()` を呼ぶと毎フレームつなぎ目がずれてチリチリ鳴った、こあ 2026-12-12）。
- メガドラの音：出力ローパス（`md_set_audio_filter`）は使わない（小さく丸くなるだけ、こあ「丸ないほうがいいかも」2026-12-12）。ノイズは元から直した：mdcore に `md/mdcore-aicoding.patch` を当ててビルド（ミキサーのフィルタ状態をセーブステートに入れて先読みでも音が完全一致／PSG を本来のクロックで帯域制限／YM2612 を14ビットのまま・段差なし／DAC の書き込み時刻を正確に積分し書き込みレートの0.43倍で再構成／PSG を +4.7dB して mednafen と同じ FM:PSG の比に。こあ「FM優位でPSGが弱い」2026-12-12）。ブラウザのレートへは窓付き sinc（32タップ）で変換（直線補間は高音が折り返してシャリシャリ鳴った）。詳細は `arcade/retro/md/README.md`。

## 4. 操作
- ファミコン：十字＝矢印/WASD、A＝Z・Space・K、B＝X・C・J、START＝Enter、SELECT＝Shift・Backspace。
- NEOGEO：A＝Z・A・Space、B＝X・S、C＝C・D、D＝V・F、START＝Enter、SELECT＝Shift。パッドは games.js の `padFace`。
- メガドラ：A＝Z・A、B＝X・S・Space、C＝C・D、X/Y/Z＝Q/W/E、START＝Enter、MODE＝Shift。6ボタンパッドは games.js で `six: true` のゲームだけ（既定は3ボタン。TH を1.5ms以内に3回以上切り替えて読むゲームは6ボタンだと十字キーが効かなくなる。ぺったんたん！がそうだった、こあ 2026-12-11）。
- ゲームパッド（標準配置）：ファミコンは下/左＝B・右/上＝A、メガドラは左＝A・下＝B・右＝C。Home ボタンでメニュー。
  - ゲームごとに games.js の `padFace` で原作アーケードの配置にできる。ぺったんたん！ファミコン版は BITBOX ARCADE と同じく A・B（下・右）＝ジャンプ（ファミコンのA）、X・Y（左・上）と RB/RT＝うちわ（ファミコンのB）（こあ 2026-12-11）。操作の一覧に「パッド」の行で出す。
- 操作方法はヘッダーの本アイコン（または H キー）で開く「あそびかた」カード（こあ 2026-12-11）。開いている間ゲームは止まり、「とじる」/Esc/H で再開。PCはキー表、タッチ端末は画面ボタンの表。タイトル・ポーズのカードには操作表を出さない。
- Esc / P でポーズメニュー（つづける・セーブから再開（あれば）・セーブ（PCのみ）・リセット・やめる）。タッチ端末は十字キー＋ゲームの pad ボタン＋SELECT/START。

- ROM は `cache: 'no-cache'` で読む（毎回サーバーに確認、変わっていなければ 304）。ROM を作り直したとき、ブラウザに残った古い ROM で遊ばれないように（こあ 2026-12-11、直したはずの不具合が出ると報告があった）。

## 5. セーブ
- ゲーム内のバッテリーセーブ（ハイスコア等）：localStorage `retro-sram-<id>`（約1秒ごと・やめる時・ページを離れる時）。
- **途中セーブは現在無効**（こあ 2026-12-11「一旦セーブ機能無効にしてください」）：app.js の `SAVES = false`。セーブボタン・ポーズの「セーブ」「セーブから再開」・自動の中断保存・やめる時の確認を出さず、残っている `retro-save-<id>`/`retro-auto-<id>` は読み込み時に消す。戻すときは `SAVES = true`。
- 途中セーブ（共通ルール、shared/gamesave.js）：`retro-save-<id>`（セーブ／やめる時の確認）、ページを離れた時は `retro-auto-<id>`（「中断したところから」）。中身はエミュレータの状態。
- 状態には ROM の指紋（長さ＋FNV-1a、`rom`）を付ける。読み込んだ ROM と違う（ROM 更新前の状態・指紋なしの旧データ）ものは使わずに消す。違う ROM の状態を読むと新しいプログラムが古い RAM で走って画面が崩れたまま（離れるたびにまた保存される）になった（2026-12-11）。
