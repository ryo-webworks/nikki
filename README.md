# 日記

メモ・モーニングページ・5分間ジャーナルの 3 つを、スマホと Mac で使える日記アプリ（第 1 段階：Web アプリ）。

## 動かす

```bash
npm install
npm run dev
```

Supabase を設定していないときは、ブラウザの中だけに保存して動く。

## 同期を有効にする（Supabase）

1. Supabase でプロジェクトを作る
2. SQL Editor で `supabase/migrations/0001_init.sql` を実行する
3. Authentication → URL Configuration の Site URL に、アプリの URL を入れる
4. `.env.example` を `.env` にコピーし、Project URL と anon key を入れる

## テスト

```bash
npm test
```
