// microCMSの blogs と works にダミー記事を作成するスクリプト
//
// 使い方:
//   1. .env.local に MICROCMS_SERVICE_DOMAIN と MICROCMS_WRITE_API_KEY（POST権限付きのキー）を書く
//   2. npm run seed            … blogs と works に3件ずつ公開で作成
//      npm run seed -- --draft … 下書きとして作成
//      npm run seed -- --count 5 … 件数を変更（各API）
//      npm run seed -- --only blogs … 片方だけ作成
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
const count = countIndex >= 0 ? Number(args[countIndex + 1]) : 3;
const onlyIndex = args.indexOf("--only");
const only = onlyIndex >= 0 ? args[onlyIndex + 1] : null;

if (!Number.isInteger(count) || count < 1) {
  console.error("--count には1以上の整数を指定してください。");
  process.exit(1);
}

const client = createClient({ serviceDomain, apiKey });

const blogTopics = [
  "Next.jsのApp Routerを触ってみた",
  "CSS Modulesで配色を整える",
  "microCMSで記事を管理する",
  "GitHub Pagesにデプロイするまで",
  "ダークモード対応のメモ",
];

const workTopics = [
  "ポートフォリオサイト",
  "タイピング練習アプリ",
  "天気予報ビューア",
  "ToDoリスト",
  "家計簿ツール",
];

function body(title) {
  return [
    `<h2>${title}について</h2>`,
    "<p>これはシードスクリプトで作成したダミーの本文です。表示確認のために使っています。</p>",
    "<p>段落を複数入れて、本文の行間や余白の見え方を確認できるようにしています。</p>",
    "<ul><li>リストの1項目目</li><li>リストの2項目目</li></ul>",
  ].join("");
}

function blogContent(i) {
  const title = `【ダミー】${blogTopics[i % blogTopics.length]}`;
  return {
    title,
    description: "シードスクリプトで作成したダミー記事です。",
    content: body(title),
  };
}

function workContent(i) {
  const title = `【ダミー】${workTopics[i % workTopics.length]}`;
  return {
    title,
    description: "シードスクリプトで作成したダミー作品です。",
    content: body(title),
    url: "https://example.com/",
  };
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

async function seed(endpoint, makeContent) {
  console.log(`${endpoint} に${count}件作成します${isDraft ? "（下書き）" : ""}`);
  for (let i = 0; i < count; i++) {
    const content = makeContent(i);
    const { id } = await create(endpoint, content);
    console.log(`  作成: ${id}  ${content.title}`);
  }
}

try {
  if (!only || only === "blogs") {
    await seed("blogs", blogContent);
  }
  if (!only || only === "works") {
    await seed("works", workContent);
  }
  console.log("完了しました。");
} catch (error) {
  console.error("作成に失敗しました:", error?.message ?? error);
  if (error?.status === 401) {
    console.error("APIキーが正しいか確認してください。");
  } else if (error?.status === 403) {
    console.error("APIキーにPOST（コンテンツの作成）権限が付いているか確認してください。");
  } else if (error?.status === 404) {
    console.error("APIのエンドポイント名（blogs / works）が管理画面と一致しているか確認してください。");
  }
  process.exit(1);
}
