# 5秒Wikipedia

日本語Wikipediaの記事を5秒だけ読み、3問のクイズで記憶力を試すゲームです。ジャンル選択、答え合わせ、PT、月間世界ランキングに対応しています。

## ゲームルール

- 1記事につき3問
- 正解: `+100 PT`
- 不正解: `-30 PT`（合計PTは0未満になりません）
- 3問全問正解: `+100 PT`
- 5問連続正解ごと: `+50 PT`
- 日本時間で毎月シーズン更新
- 毎日最初の30問だけランク戦。以降は練習モード

同点時は、PT、正解率、パーフェクト回数、最大連続正解、更新日時の順で順位を決めます。

## 構成

- フロントエンド: vinext / React / TypeScript
- 記事取得: MediaWiki API
- 認証: Supabase Authの匿名サインイン
- API: Supabase Edge Functions
- 永続化: Supabase Postgres
- セキュリティ: RLS、サーバー採点、回答の一意制約、5秒経過チェック、レート制限

Supabaseが未設定、または一時的に通信できない場合も、既存ゲームは練習モードで続行します。

## ローカル開発

Node.js 22以降とpnpmを使用します。

```bash
pnpm install
Copy-Item .env.example .env.local
pnpm dev
```

`.env.local` にブラウザ公開可能な2項目を設定します。

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

`SUPABASE_SERVICE_ROLE_KEY`、DB接続情報、実際の`.env`はコミットしないでください。

## Supabaseセットアップ

1. Supabaseプロジェクトを作成します。
2. AuthenticationのAnonymous Sign-Insを有効にします。
3. Supabase CLIでプロジェクトをリンクします。
4. マイグレーションを適用します。
5. 5つのEdge Functionsをデプロイします。
6. 公開サイトのoriginをEdge Function secretに設定します。

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
supabase functions deploy player-profile
supabase functions deploy start-ranked-session
supabase functions deploy submit-ranked-answer
supabase functions deploy ranked-result
supabase functions deploy leaderboard
supabase secrets set ALLOWED_ORIGINS=https://your-site.example
```

Supabaseが標準で提供する `SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY` はEdge Functions内だけで参照します。サービスロールキーをフロントエンドやGitHub Actionsに設定しないでください。

## データベース

`supabase/migrations/202608140001_world_ranking.sql` が次を作成します。

- `player_profiles`: 名前、累計PT、連続正解、通算記録
- `season_scores`: 月間PTと順位用集計
- `ranked_sessions`: 記事、出題、正解を保持する非公開セッション
- `ranked_answers`: 回答履歴とPT内訳

正解は `ranked_sessions.questions` にのみ保存し、RLSと権限剥奪でクライアントから読めないようにしています。採点は `submit_ranked_answer` のトランザクションで行い、`(session_id, question_index)` の一意制約で二重加点を防止します。

## API

- `player-profile`: プロフィール取得・ニックネーム更新
- `start-ranked-session`: 記事と正解をサーバーで保存し、正解を除いた3問を返す
- `submit-ranked-answer`: 1問ずつ採点してPT・連続正解・日次回数を更新
- `ranked-result`: 完了済みセッションの結果を返す
- `leaderboard`: 月間上位100人と自分の順位を返す

すべて匿名ユーザーのJWTが必須です。

## 検証

```bash
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run build
pnpm run test:quality-live
```

Pull Requestでは `.github/workflows/ci.yml` がフロントエンドとEdge Functionsの型検査、lint、test、buildを実行します。CIにSupabaseの秘密鍵は不要です。
