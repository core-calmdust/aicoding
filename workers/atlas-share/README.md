# atlas-share（結果ごとのシェア画像）

世界のボドゲ大百科の「結果をシェア」で、SNSのリンクの画像（サムネ）をその結果のカードにする Cloudflare Worker。無料プランで動く。

- アプリ（`atlas/share.js`）が描いた 1200×630 のカードを JPEG で送る → Worker が KV に30日置く → `https://atlas-share.<サブドメイン>.workers.dev/r/<ゲームID>/<ID>` を返す
- そのページの og:image がそのカード（SNS のプレビュー）
- （2026-12-08 ユーザー「ゲーム紹介ではなくスコア表示で」「共有ボタンは全てスコア」）人が開くと、その場でカード（スコア）を画面いっぱいに見せる「スコア表示」のページ。上に「世界のボドゲ大百科」、下に「このゲームで遊ぶ」ボタン（大百科のゲームは `atlas/#games/<ゲームID>`、単独ページのゲームはそのページ）。すぐには移らない。14言語（カードの言語。期限切れはブラウザの言語）
- 期限切れ・見つからないときも同じページで「保存期間（30日）が過ぎました」と出し、ボタンは残す。プレビューはゲームの絵（大百科は `images/atlas/og/<ゲームID>.jpg`、単独ページは `images/<ゲームID>.webp`。前の移り先のページと同じ絵）
- （2026-12-07）パズルの単独ページ（`shared/sharecard.js`：すうじループ・はちみつスイーパー・橋をかけろ・ひとふでライン・さんすうクロス・にょろろんアナゴン・まいにち数独・すぴーど数独・だつごくスライダー！・さめが〜め POP!）から送ったカードは `…/g/<ゲームID>/<ID>`。同じスコア表示のページで、ボタンの行き先がそのゲームのページ（`puzzle/slither/` など）。対象のゲームは `src/index.js` の `PAGES`
- Worker では絵を描かない（描くと1枚約110msで、無料枠のCPU 10msを超える）

| 無料枠 | 上限 | この使い方 |
| --- | --- | --- |
| Worker リクエスト | 10万/日 | 共有ページ＋画像 |
| KV 書き込み | 1,000/日 | 共有シートを開くたびに1（大百科とパズルの単独ページで共有） |
| KV 容量 | 1GB | 1枚約100KB・30日 |

上限はどれも毎日 9:00（日本時間）にリセット。超えたぶんはアプリがゲームごとのページのリンクを使う。

## 初回の設定（オーナーが行う）

1. Cloudflare の無料アカウントを作り、Workers & Pages を開いて workers.dev のサブドメインを決める
2. Storage & Databases → KV → Create で「atlas-share」を作り、ID を控える
3. Turnstile → Add widget：ホスト名 `core-calmdust.github.io`、モード Managed。サイトキーとシークレットキーを控える
4. My Profile → API Tokens → Create Token → テンプレート「Edit Cloudflare Workers」でトークンを作る。アカウントIDは Workers & Pages の右側にある
5. GitHub のリポジトリ → Settings → Secrets and variables → Actions
   - Secrets：`CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID`・`TURNSTILE_SECRET`
   - Variables：`ATLAS_SHARE_KV_ID`
6. Actions → 「atlas-share worker」→ Run workflow でデプロイ（以後は main に `workers/atlas-share/` の変更が入るたびに自動）
7. 動いたら `atlas/share.js` の `CFG` に Worker のURL（`https://atlas-share.<サブドメイン>.workers.dev`）と Turnstile のサイトキーを入れる。ここで初めてアプリから送るようになる

## 手元で試す

```
cd workers/atlas-share
echo 'TURNSTILE_SECRET=1x0000000000000000000000000000000AA' > .dev.vars   # Turnstile のテスト用キー（常に通る）
npx wrangler dev
```

`ALLOWED_ORIGINS` に手元のページのオリジン（例 `http://localhost:8000`）を足すこと（コミットはしない）。
