// microCMSの blogs と works にダミー記事を作成するスクリプト
//
// 使い方:
//   1. .env.local に MICROCMS_SERVICE_DOMAIN と MICROCMS_WRITE_API_KEY（POST権限付きのキー）を書く
//   2. npm run seed            … blogs と works に7件ずつ公開で作成（長さや項目の有無が違う7パターン）
//      npm run seed -- --draft … 下書きとして作成
//      npm run seed -- --count 5 … 件数を変更（各API）
//      npm run seed -- --only blogs … 片方だけ作成
//      npm run seed -- --clean   … タイトルが【ダミー】の記事をまとめて削除（GETとDELETE権限が必要）
//
// 画像（eyecatch）はWrite APIでは直接アップロードできないので、作成後に管理画面で設定してください。

import { createClient } from "microcms-js-sdk";

const serviceDomain = process.env.MICROCMS_SERVICE_DOMAIN;
const apiKey = process.env.MICROCMS_WRITE_API_KEY;

if (!serviceDomain || !apiKey) {
  console.error(
    "MICROCMS_SERVICE_DOMAIN と MICROCMS_WRITE_API_KEY を .env.local に設定してください。"
  );
  process.exit(1);
}

const args = process.argv.slice(2);
const isDraft = args.includes("--draft");
const countIndex = args.indexOf("--count");
const count = countIndex >= 0 ? Number(args[countIndex + 1]) : 7;
const isClean = args.includes("--clean");
const onlyIndex = args.indexOf("--only");
const only = onlyIndex >= 0 ? args[onlyIndex + 1] : null;

if (!Number.isInteger(count) || count < 1) {
  console.error("--count には1以上の整数を指定してください。");
  process.exit(1);
}

const client = createClient({ serviceDomain, apiKey });

// レイアウト確認用に、タイトル・説明文・本文の長さや有無が違うパターンを順番に使う
const patterns = [
  {
    label: "標準",
    title: "Next.jsのApp Routerを触ってみた",
    description: "ダミーの説明文です。一覧カードでの見え方を確認します。",
    body: "standard",
  },
  {
    label: "短いタイトル",
    title: "メモ",
    description: "短い説明。",
    body: "short",
  },
  {
    label: "長いタイトル",
    title:
      "とても長いタイトルのダミー記事です。カードや詳細ページで折り返しや省略がどう表示されるかを確認するために、わざと長くしています",
    description: "タイトルが長いときの表示確認用です。",
    body: "standard",
  },
  {
    label: "説明文なし",
    title: "説明文が未設定の記事",
    description: null, // 本文の冒頭が説明文として使われるかの確認
    body: "long",
  },
  {
    label: "長い説明文",
    title: "説明文がとても長い記事",
    description:
      "ここは長い説明文のダミーです。一覧カードでは何行まで表示されるのか、詳細ページのリード文ではどのように折り返されるのかを確認するために、文章をかなり長くしています。さらにもう一文足して、三行以上になるようにしています。",
    body: "standard",
  },
  {
    label: "装飾たっぷり",
    title: "本文の装飾を全部入れた記事",
    description: "見出し、リスト、引用、コード、表、画像の表示確認用です。",
    body: "rich",
  },
  {
    label: "英語",
    title: "English title with a verylongwordwithoutanyspacestocheckoverflowbehavior",
    description: "An English description to check fonts and line breaks.",
    body: "english",
  },
];

const bodies = {
  short: "<p>短い本文です。</p>",
  standard: [
    "<h2>はじめに</h2>",
    "<p>これはシードスクリプトで作成したダミーの本文です。表示確認のために使っています。</p>",
    "<p>段落を複数入れて、本文の行間や余白の見え方を確認できるようにしています。</p>",
    "<ul><li>リストの1項目目</li><li>リストの2項目目</li></ul>",
  ].join(""),
  long: Array.from(
    { length: 8 },
    (_, i) =>
      `<h2>見出し${i + 1}</h2><p>${"長い本文のダミーです。スクロールしたときの表示や、トップへ戻るボタンの動きを確認できます。".repeat(4)}</p>`
  ).join(""),
  rich: [
    "<h2>見出し2</h2>",
    "<p>通常の段落に<strong>太字</strong>、<em>斜体</em>、<a href=\"https://example.com/\">リンク</a>を含めています。</p>",
    "<h3>見出し3</h3>",
    "<ul><li>箇条書き1</li><li>箇条書き2<ul><li>入れ子の項目</li></ul></li></ul>",
    "<ol><li>番号付き1</li><li>番号付き2</li></ol>",
    "<blockquote><p>引用ブロックのダミーです。</p></blockquote>",
    "<pre><code>const message = \"Hello, microCMS\";\nconsole.log(message);</code></pre>",
    "<table><tbody><tr><th>項目</th><th>内容</th></tr><tr><td>A</td><td>表のセル</td></tr><tr><td>B</td><td>表のセル</td></tr></tbody></table>",
    "<figure><img src=\"https://placehold.co/800x450/png\" alt=\"ダミー画像\"></figure>",
    "<hr>",
    "<p>最後の段落です。</p>",
  ].join(""),
  english: [
    "<h2>Introduction</h2>",
    "<p>This is a dummy body written in English. It helps to check fonts, letter spacing and line breaks.</p>",
    "<p>https://example.com/a/very/long/url/that/might/overflow/the/container/if/word-break/is/not/set</p>",
  ].join(""),
};

function makeContent(endpoint, i) {
  const pattern = patterns[i % patterns.length];
  const round = Math.floor(i / patterns.length);
  const suffix = round > 0 ? ` (${round + 1})` : "";
  const content = {
    title: `【ダミー】${pattern.title}${suffix}`,
    content: bodies[pattern.body],
  };
  if (pattern.description) {
    content.description = pattern.description;
  }
  if (endpoint === "works" && i % 2 === 0) {
    content.url = "https://example.com/"; // URLありとなしの両方を確認する
  }
  return content;
}

// APIスキーマに無いフィールドを送ると400になるので、そのときは title と content だけで再送する
async function create(endpoint, content) {
  try {
    return await client.create({ endpoint, content, isDraft });
  } catch (error) {
    if (error?.status !== 400) {
      throw error;
    }
    console.warn(
      `  ${endpoint}: 400エラーのため title と content だけで再送します（${error.message}）`
    );
    const { title, content: html } = content;
    return client.create({ endpoint, content: { title, content: html }, isDraft });
  }
}

async function seed(endpoint) {
  console.log(`${endpoint} に${count}件作成します${isDraft ? "（下書き）" : ""}`);
  for (let i = 0; i < count; i++) {
    const content = makeContent(endpoint, i);
    const { id } = await create(endpoint, content);
    console.log(`  作成: ${id}  ${content.title}`);
  }
}

// タイトルが【ダミー】で始まる記事をまとめて削除する（GETとDELETEの権限が必要）
async function clean(endpoint) {
  const contents = await client.getAllContents({
    endpoint,
    queries: { fields: "id,title", filters: "title[begins_with]【ダミー】" },
  });
  console.log(`${endpoint} のダミー記事を${contents.length}件削除します`);
  for (const { id, title } of contents) {
    await client.delete({ endpoint, contentId: id });
    console.log(`  削除: ${id}  ${title}`);
  }
}

try {
  for (const endpoint of ["blogs", "works"]) {
    if (only && only !== endpoint) {
      continue;
    }
    await (isClean ? clean(endpoint) : seed(endpoint));
  }
  console.log("完了しました。");
} catch (error) {
  console.error("作成に失敗しました:", error?.message ?? error);
  if (error?.status === 401) {
    console.error("APIキーが正しいか確認してください。");
  } else if (error?.status === 403) {
    console.error(
      "APIキーの権限を確認してください（作成はPOST、--clean はGETとDELETEが必要です）。"
    );
  } else if (error?.status === 404) {
    console.error("APIのエンドポイント名（blogs / works）が管理画面と一致しているか確認してください。");
  }
  process.exit(1);
}
