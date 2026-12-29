import { readingLeafCount, type BookMeta } from "../../domain/book.ts";
import { formatLabel, readingPercent } from "./shelfGeometry.ts";

const MAX_BLURB_LENGTH = 78;

/** A short excerpt for the open-book preview flap, falling back to book facts. */
export function bookBlurb(book: BookMeta): string {
  for (const page of book.pages) {
    if (page.kind !== "text") continue;
    const text = page.text.replace(/\s+/g, " ").trim();
    if (!text) continue;
    return text.length > MAX_BLURB_LENGTH
      ? `${text.slice(0, MAX_BLURB_LENGTH).trimEnd()}…`
      : text;
  }
  return `一本 ${formatLabel(book.format)} 藏书，共 ${readingLeafCount(book)} 页，点击“阅读”打开全书。`;
}

export function bookPreviewMeta(book: BookMeta): string {
  const parts = [formatLabel(book.format), `${readingLeafCount(book)} 页`];
  const percent = readingPercent(book.progress);
  if (percent > 0) parts.push(`${percent}%`);
  return parts.join(" · ");
}
