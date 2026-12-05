import type { MicroCMSImage } from "microcms-js-sdk";

// 一覧のカードに必要な情報だけをまとめた形（クライアントにも渡せる）
export type ListItem = {
  id: string;
  title: string;
  description: string;
  eyecatch?: MicroCMSImage;
  eyecatchAlt?: string;
  publishedAt?: string;
  // 検索用のテキスト（タイトル・説明・本文をつなげたもの）
  searchText: string;
};

// HTMLタグを取り除いて、ただの文章にする
export function stripHtml(html: string) {
  return html
    // 段落や改行の区切りは空白に、それ以外のタグはそのまま消す
    .replace(/<(br|\/p|\/h\d|\/li|\/div|\/td|\/th)\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// 全角・半角、大文字・小文字の違いを無視して比べられるようにする
export function normalizeForSearch(text: string) {
  return text.normalize("NFKC").toLowerCase();
}
