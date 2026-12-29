import { chapterForLocation, isImageBook, locationCount, type ShelfBook } from "../../domain/book.ts";
import { formatLabel, readingPercent } from "./shelfGeometry.ts";

const MAX_BLURB_LENGTH = 78;

function hasFixedPages(book: ShelfBook): boolean {
  return book.format === "pdf" || isImageBook(book);
}

export function bookExtent(book: ShelfBook): string {
  if (hasFixedPages(book)) return `${locationCount(book)} 页`;
  const chapters = book.toc.filter((entry) => (entry.depth ?? 0) === 0);
  return chapters.length && (chapters.length > 1 || chapters[0].label !== book.title)
    ? `${chapters.length} 章` : "流式正文";
}

export function shelfReadLabel(book: ShelfBook, sample: boolean): string {
  if (book.lastReadAt || book.lastLocation || book.progress > 0) return "继续阅读";
  return sample ? "阅读示例" : "开始阅读";
}

export function recentPersonalBook(books: ShelfBook[]): ShelfBook | undefined {
  let recent: ShelfBook | undefined;
  for (const book of books) {
    if (!book.lastReadAt && !book.lastLocation && !book.progress) continue;
    if (!recent || (book.lastReadAt ?? 0) > (recent.lastReadAt ?? 0)) recent = book;
  }
  return recent;
}

export function resumePosition(book: ShelfBook): string {
  const location = book.lastLocation;
  const chapter = location && chapterForLocation(book, location)?.label;
  if (location && hasFixedPages(book)) return `第 ${location.index + 1} 页`;
  return chapter && chapter !== book.title ? chapter : `阅读进度 ${readingPercent(book.progress)}%`;
}

/** Show an excerpt of the first text page, without loading full book content on the shelf. */
export function bookBlurb(book: ShelfBook): string {
  const excerpt = "contentInfo" in book ? book.contentInfo.blurb : book.pages
    .find((page) => page.kind === "text" && page.text.trim());
  const text = (typeof excerpt === "string" ? excerpt : excerpt?.kind === "text" ? excerpt.text : "")
    .replace(/\s+/g, " ").trim();
  if (text) return text.length > MAX_BLURB_LENGTH
    ? `${text.slice(0, MAX_BLURB_LENGTH).trimEnd()}…` : text;
  return hasFixedPages(book)
    ? `一本 ${formatLabel(book.format)} 藏书，共 ${locationCount(book)} 页。`
    : `一本 ${formatLabel(book.format)} 藏书。`;
}

export function bookPreviewMeta(book: ShelfBook): string {
  const parts = [formatLabel(book.format), bookExtent(book)];
  const percent = readingPercent(book.progress);
  if (percent > 0) parts.push(`${percent}%`);
  return parts.join(" · ");
}
