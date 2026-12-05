import { cache } from "react";
import { createClient, isMicroCMSRequestError } from "microcms-js-sdk";
import type { MicroCMSImage, MicroCMSListContent } from "microcms-js-sdk";
import { normalizeForSearch, stripHtml } from "./content";
import type { ListItem } from "./content";

const serviceDomain = process.env.MICROCMS_SERVICE_DOMAIN ?? "";
const apiKey = process.env.MICROCMS_API_KEY ?? "";

// キーが未設定のときは0件として扱い、ビルドを止めない
const client = serviceDomain && apiKey ? createClient({ serviceDomain, apiKey }) : null;

type Content = MicroCMSListContent & {
  title: string;
  description?: string;
  eyecatch?: MicroCMSImage;
  eyecatchAlt?: string;
  content?: string;
};

export type Work = Content & { url?: string };
export type Blog = Content;

const LIST_FIELDS = "id,title,description,eyecatch,eyecatchAlt,content,publishedAt";

async function getList<T>(endpoint: string, limit: number) {
  if (!client) {
    return [];
  }
  const { contents } = await client.getList<T>({
    endpoint,
    queries: { limit, orders: "-publishedAt", fields: LIST_FIELDS },
  });
  return contents;
}

// 一覧ページ用に、100件を超えても全件を取得する
async function getAll<T>(endpoint: string) {
  if (!client) {
    return [];
  }
  return client.getAllContents<T>({
    endpoint,
    queries: { orders: "-publishedAt", fields: LIST_FIELDS },
  });
}

async function getIds(endpoint: string) {
  return client ? client.getAllContentIds({ endpoint }) : [];
}

async function getDetail<T>(endpoint: string, contentId: string) {
  if (!client) {
    return null;
  }
  try {
    return await client.getListDetail<T>({ endpoint, contentId });
  } catch (error) {
    if (isMicroCMSRequestError(error) && error.status === 404) {
      return null;
    }
    throw error;
  }
}

// APIが未作成のときは0件として扱い、ビルドを止めない
async function emptyIfMissing<T>(request: Promise<T[]>) {
  try {
    return await request;
  } catch (error) {
    if (isMicroCMSRequestError(error) && error.status === 404) {
      return [];
    }
    throw error;
  }
}

// output: export は空配列だとビルドエラーになるので、0件ならダミーを返す（そのURLは404になる）
export function toStaticParams(ids: string[]) {
  return (ids.length > 0 ? ids : ["none"]).map((id) => ({ id }));
}

// 説明文が未設定のときは本文の冒頭を使う
export function getDescription({ description, content }: Content) {
  if (description) {
    return description;
  }
  // 本文も未設定（空のフィールドはAPIから省かれる）なら空文字にする
  const text = stripHtml(content ?? "");
  return text.length > 80 ? `${text.slice(0, 80)}…` : text;
}

// カード表示と検索に必要な項目だけに絞る
export function toListItem(item: Content): ListItem {
  const description = getDescription(item);
  return {
    id: item.id,
    title: item.title,
    description,
    eyecatch: item.eyecatch,
    eyecatchAlt: item.eyecatchAlt,
    publishedAt: item.publishedAt,
    searchText: normalizeForSearch(
      [item.title, description, stripHtml(item.content ?? "")].join(" "),
    ),
  };
}

export const getWorks = (limit = 100) => getList<Work>("works", limit);
export const getAllWorks = () => getAll<Work>("works");
// generateMetadata とページ本体で同じ記事を2回取得しないよう、1回の描画の中で使い回す
export const getWork = cache((id: string) => getDetail<Work>("works", id));
export const getWorkIds = () => getIds("works");

export const getBlogs = (limit = 100) => emptyIfMissing(getList<Blog>("blogs", limit));
export const getAllBlogs = () => emptyIfMissing(getAll<Blog>("blogs"));
export const getBlog = cache((id: string) => getDetail<Blog>("blogs", id));
export const getBlogIds = () => emptyIfMissing(getIds("blogs"));
