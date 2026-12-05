const TIME_ZONE = "Asia/Tokyo";

export function formatDate(date: string) {
  return new Date(date).toLocaleDateString("ja-JP", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// 日付を「2026-12」の形にする（月ごとの絞り込みに使う）
export function toMonthKey(date: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date(date));
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  return `${year}-${month}`;
}

// 「2026-12」を「2026年12月」にする
export function formatMonthKey(key: string) {
  const [year, month] = key.split("-");
  return `${year}年${Number(month)}月`;
}
