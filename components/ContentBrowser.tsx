"use client";

import { Suspense, useEffect, useId, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { useSearchParams } from "next/navigation";
import type { ListItem } from "@/lib/content";
import { normalizeForSearch } from "@/lib/content";
import { formatMonthKey, toMonthKey } from "@/lib/date";
import { site } from "@/data/site";
import ContentList from "./ContentList";
import styles from "@/app/site.module.css";

type Props = {
  basePath: "/works" | "/blogs";
  items: ListItem[];
  // 1ページに表示する件数
  perPage?: number;
};

// 入力が止まってから検索するまでの待ち時間（ミリ秒）
const SEARCH_DELAY = 400;

type Params = { get(name: string): string | null; toString(): string };

const EMPTY_PARAMS: Params = new URLSearchParams();

// 検索・月の絞り込み・ページ送りができる一覧
// 条件はURLの ?q= / ?month= / ?page= に入れるので、共有や再読み込みでも同じ表示になる
export default function ContentBrowser(props: Props) {
  return (
    // 静的書き出しではURLのクエリがビルド時にわからないため、
    // HTMLには条件なしの1ページ目を出しておき、表示後にURLの条件で描き直す
    <Suspense fallback={<Browser {...props} params={EMPTY_PARAMS} />}>
      <BrowserWithParams {...props} />
    </Suspense>
  );
}

function BrowserWithParams(props: Props) {
  const params = useSearchParams();
  return <Browser {...props} params={params} />;
}

function Browser({
  basePath,
  items,
  perPage = 9,
  params,
}: Props & { params: Params }) {
  const labels = site.labels.list;
  const id = useId();
  const topRef = useRef<HTMLDivElement>(null);

  const urlQuery = params.get("q") ?? "";
  const month = params.get("month") ?? "";
  const pageParam = Number(params.get("page") ?? "1");

  // input: 入力欄の文字 / query: 実際に検索に使っている（確定した）文字
  // 入力のたびに一覧を描き直すとちらつくので、確定してから検索する
  const [input, setInput] = useState(urlQuery);
  const [query, setQuery] = useState(urlQuery);
  // URLが戻る/進むで変わったときだけ、入力欄と検索語をURLに合わせる
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);
  if (urlQuery !== syncedQuery) {
    setSyncedQuery(urlQuery);
    setQuery(urlQuery);
    setInput(urlQuery);
  }

  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  // 公開月ごとの件数（新しい月が先）
  const months = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      if (!item.publishedAt) continue;
      const key = toMonthKey(item.publishedAt);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts].sort(([a], [b]) => b.localeCompare(a));
  }, [items]);

  const filtered = useMemo(() => {
    // 空白で区切った言葉を、すべて含むものだけ残す
    const terms = normalizeForSearch(query).split(/\s+/).filter(Boolean);
    return items.filter(
      (item) =>
        (!month ||
          (item.publishedAt && toMonthKey(item.publishedAt) === month)) &&
        terms.every((term) => item.searchText.includes(term)),
    );
  }, [items, query, month]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const page =
    Number.isInteger(pageParam) && pageParam >= 1
      ? Math.min(pageParam, totalPages)
      : 1;
  const start = (page - 1) * perPage;
  const visible = filtered.slice(start, start + perPage);
  const isFiltered = query !== "" || input.trim() !== "" || month !== "";

  // 条件を変えたURL（同じページ内の相対URL）を作る
  const hrefWith = (changes: { q?: string; month?: string; page?: number }) => {
    const next = new URLSearchParams(params.toString());
    const values = { q: query, month, page, ...changes };
    for (const [key, value] of Object.entries(values)) {
      if (value === "" || value === 1 || value === undefined) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    }
    const qs = next.toString();
    return qs ? `?${qs}` : "./";
  };

  // Next.jsのルーターはhistory APIと連動するので、ページを読み込み直さずにURLだけ変える
  const replaceUrl = (href: string) => window.history.replaceState(null, "", href);
  const pushUrl = (href: string) => window.history.pushState(null, "", href);

  const scrollToTop = () => {
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const onPageClick = (e: MouseEvent<HTMLAnchorElement>, target: number) => {
    // 新しいタブで開くなどの操作はブラウザに任せる
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    pushUrl(hrefWith({ page: target }));
    scrollToTop();
  };

  // 検索語を確定して一覧に反映する
  const applySearch = (value: string) => {
    clearTimeout(timerRef.current);
    const next = value.trim();
    if (next === query) return;
    setQuery(next);
    setSyncedQuery(next);
    replaceUrl(hrefWith({ q: next, page: 1 }));
  };

  // 待っている間に月などが変わっても、最新の状態で検索する
  const applySearchRef = useRef(applySearch);
  useEffect(() => {
    applySearchRef.current = applySearch;
  });

  // 入力が少し止まったら検索する
  const scheduleSearch = (value: string) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(
      () => applySearchRef.current(value),
      SEARCH_DELAY,
    );
  };

  const clear = () => {
    clearTimeout(timerRef.current);
    setInput("");
    setQuery("");
    setSyncedQuery("");
    pushUrl(hrefWith({ q: "", month: "", page: 1 }));
  };

  return (
    <div ref={topRef} className={styles.browser}>
      <form
        role="search"
        className={styles.filters}
        // Enterキーや検索ボタンで、待たずにすぐ検索する
        onSubmit={(e) => {
          e.preventDefault();
          applySearch(input);
        }}
      >
        <div className={styles.field}>
          <label htmlFor={`${id}-q`}>{labels.searchLabel}</label>
          <div className={styles.searchRow}>
            <input
              id={`${id}-q`}
              type="search"
              className={styles.input}
              value={input}
              placeholder={labels.searchPlaceholder}
              enterKeyHint="search"
              onChange={(e) => {
                const value = e.target.value;
                setInput(value);
                // ×ボタンなどで空になったときは、すぐ全件に戻す
                if (value === "") {
                  applySearch("");
                  return;
                }
                // 日本語入力の変換中は検索しない
                if ((e.nativeEvent as InputEvent).isComposing) {
                  clearTimeout(timerRef.current);
                  return;
                }
                scheduleSearch(value);
              }}
              // 変換を確定したら検索する（ブラウザによっては確定時にonChangeが来ないため）
              onCompositionEnd={(e) => scheduleSearch(e.currentTarget.value)}
            />
            <button type="submit" className={styles.searchButton}>
              {labels.searchButton}
            </button>
          </div>
        </div>
        <div className={styles.field}>
          <label htmlFor={`${id}-month`}>{labels.monthLabel}</label>
          <select
            id={`${id}-month`}
            className={styles.input}
            value={month}
            onChange={(e) => pushUrl(hrefWith({ month: e.target.value, page: 1 }))}
          >
            <option value="">{labels.allMonths}</option>
            {months.map(([key, count]) => (
              <option key={key} value={key}>
                {formatMonthKey(key)}（{count}）
              </option>
            ))}
            {/* URLで指定された月に記事がないときも、選択中の値として出しておく */}
            {month && !months.some(([key]) => key === month) && (
              <option value={month}>
                {/^\d{4}-\d{2}$/.test(month) ? formatMonthKey(month) : month}（0）
              </option>
            )}
          </select>
        </div>
        {isFiltered && (
          <button type="button" className={styles.clearButton} onClick={clear}>
            {labels.clear}
          </button>
        )}
      </form>

      <p className={styles.resultCount} role="status">
        {filtered.length > 0
          ? labels.resultCount
              .replace("{total}", String(filtered.length))
              .replace("{from}", String(start + 1))
              .replace("{to}", String(start + visible.length))
          : ""}
      </p>

      <ContentList
        basePath={basePath}
        contents={visible}
        headingLevel="h2"
        emptyMessage={isFiltered ? labels.noResults : undefined}
      />

      {totalPages > 1 && (
        <nav className={styles.pagination} aria-label={labels.pagination}>
          <ul>
            <li>
              {page > 1 ? (
                <a href={hrefWith({ page: page - 1 })} onClick={(e) => onPageClick(e, page - 1)}>
                  {labels.prev}
                </a>
              ) : (
                <span aria-disabled="true">{labels.prev}</span>
              )}
            </li>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <li key={n}>
                <a
                  href={hrefWith({ page: n })}
                  aria-current={n === page ? "page" : undefined}
                  onClick={(e) => onPageClick(e, n)}
                >
                  {n}
                </a>
              </li>
            ))}
            <li>
              {page < totalPages ? (
                <a href={hrefWith({ page: page + 1 })} onClick={(e) => onPageClick(e, page + 1)}>
                  {labels.next}
                </a>
              ) : (
                <span aria-disabled="true">{labels.next}</span>
              )}
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
