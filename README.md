# 智猫のポートフォリオ

## サイトURL

https://tomoneko8440.github.io/react-next-portfolio/

## 概要

自己紹介、制作した作品、ブログ記事を紹介するポートフォリオサイトです。作品と記事はmicroCMSで管理しています。

## ページ構成

| ページ | パス | 内容 |
| --- | --- | --- |
| TOP | `/` | 導入文、新着の作品と記事 |
| プロフィール | `/profile` | 自己紹介、スキル、経歴、連絡先 |
| 作品一覧 | `/works` | 公開中の作品 |
| 作品詳細 | `/works/[id]` | 作品の説明と本文 |
| ブログ一覧 | `/blogs` | 公開中の記事 |
| ブログ詳細 | `/blogs/[id]` | 記事の本文 |

## 使用技術

- Next.js 16（App Router）
- React 19
- TypeScript
- CSS Modules
- microCMS（`microcms-js-sdk`）
- GitHub Pages（GitHub Actionsでデプロイ）

## デザイン方針

生成りの背景に朱色のアクセントを合わせ、内容が読みやすい落ち着いた配色にしました。ダークモードとスマートフォンにも対応しています。

## 選んだ理由

派手すぎるサイトが苦手で、落ち着いたデザインにしたかったので、このデザインにしました

## 力を入れた点

プログラムを読み理解し、一つのファイルで変更する場所をまとめるなど、自身が使いやすいサイトにしました
また、デザイン面でも読みやすくするために何色も色を試し、しっくりくる落ち着いた読みやすい色を選びました

## 生成AIの利用

### 利用した主な箇所

生成AI（Claude Code）を、次のコード案の作成に利用しました。

| 内容 | 主なファイル |
| --- | --- |
| 表示時・スクロール時にふわっと表示するアニメーション | [components/ScrollReveal.tsx](components/ScrollReveal.tsx)、[app/site.module.css](app/site.module.css)、[app/globals.css](app/globals.css) |
| ホバー時の動き（カード、ボタン、ナビの下線、テーマ切替ボタンなど） | [app/site.module.css](app/site.module.css) |
| ページ移動時のクロスフェード（ReactのViewTransition） | [app/layout.tsx](app/layout.tsx)、[app/globals.css](app/globals.css) |
| トップへ戻るボタン | [components/BackToTop.tsx](components/BackToTop.tsx) |
| 名前のタイピング演出 | [components/TypingName.tsx](components/TypingName.tsx) |
| トップ背景の動く図形 | [app/(lists)/page.tsx](app/(lists)/page.tsx)、[app/site.module.css](app/site.module.css) |
| マウスに合わせてカードが傾く演出 | [components/CardTilt.tsx](components/CardTilt.tsx) |
| スキルタグを順番に表示する演出 | [app/profile/page.tsx](app/profile/page.tsx) |
| 経歴のタイムライン線 | [components/TimelineProgress.tsx](components/TimelineProgress.tsx) |
| ページ移動時に一番上へ戻す処理 | [components/ScrollToTop.tsx](components/ScrollToTop.tsx) |
| このサイトの複雑な構文 |

<!-- ほかにも生成AIを使った箇所（サイトの初期作成、エラー調査、文章の推敲など）があれば上の表に追加する -->

### 自分で確認・修正した内容

- npm run dev で各ページを開き、アニメーションが動くか確認した
- スマートフォン幅・ダークモードでも表示が崩れないか確認した
- OSの「視差効果を減らす」をオンにしてアニメーションが止まるか確認した
- ページ移動のたびに一番上に戻るか確認した
- 速さや色など、自分で調整した値

## 内容の変更

- 作品と記事: microCMSの管理画面（公開・更新するとWebhookで自動的に再デプロイされる。手動ならGitHubのActionsタブから「Deploy to GitHub Pages」を実行）
- プロフィール、サイト名、メインカラー: [data/site.ts](data/site.ts)

### microCMS更新時の自動デプロイ設定

microCMSのWebhookに次の内容を登録すると、記事や作品の公開・更新・削除時にGitHub Actionsが実行されます。

1. GitHubで、Actionsの実行権限を持つFine-grained Personal Access Tokenを作成する
   - 対象リポジトリ: `react-next-portfolio`
   - Repository permissions: `Contents` を `Read and write`
2. microCMS管理画面の「API設定」からWebhookを追加する
   - URL: `https://api.github.com/repos/tomoneko8440/react-next-portfolio/dispatches`
   - メソッド: `POST`
   - `Authorization`: `Bearer YOUR_GITHUB_TOKEN`
   - `Accept`: `application/vnd.github+json`
   - `Content-Type`: `application/json`
   - リクエストボディ: `{"event_type":"update_microcms"}`
3. GitHub Actionsの `Deploy to GitHub Pages` が `repository_dispatch` を受け取れることを確認する

GitHubトークンはソースコードやREADMEに記載せず、Webhookのヘッダーに直接設定してください。トークンを再発行した場合は、microCMS側のWebhook設定も更新します。

## microCMSのAPI設定

`works` と `blogs` の2つをリスト形式で作成します。

| フィールドID | 種類 | 必須 | 内容 |
| --- | --- | --- | --- |
| `title` | テキストフィールド | はい | タイトル |
| `content` | リッチエディタ | はい | 本文 |
| `eyecatch` | 画像 | いいえ | サムネイル |
| `eyecatchAlt` | テキストフィールド | いいえ | サムネイルの代替テキスト（未設定ならタイトル） |
| `description` | テキストエリア | いいえ | 説明文（未設定なら本文の冒頭） |
| `url` | テキストフィールド | いいえ | 作品のURL（`works` のみ） |

## ダミー記事の作成

表示確認用に、`blogs` と `works` へダミー記事をWrite APIで作成できます。

1. microCMSの管理画面「権限管理 > APIキー」で、`blogs` と `works` に **POST** 権限を付けたキーを作成します（閲覧用キーとは分けます）。
2. `.env.local` に `MICROCMS_WRITE_API_KEY` を追加します（`.env.local` はGitに含まれません）。
3. 次のコマンドを実行します。

```bash
npm run seed                 # 各7件を公開で作成
npm run seed -- --draft      # 下書きで作成
npm run seed -- --count 5    # 件数を変更
npm run seed -- --only works # 片方だけ作成
npm run seed -- --clean      # 【ダミー】の記事をまとめて削除
```

作成される記事は、短いタイトル、長いタイトル、説明文なし、長い説明文、装飾の多い本文、英語などのパターンを順番に使うので、一覧と詳細のレイアウトをまとめて確認できます。タイトルには「【ダミー】」が付きます。`--clean` を使う場合は、キーにGETとDELETEの権限も付けてください。画像（`eyecatch`）は管理画面で設定してください。
