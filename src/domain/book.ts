import type { ReaderSettings } from "./reader.ts";

export type BookFormat = "pdf" | "epub" | "fb2" | "txt" | "cbz";

/** Position in the original content, independent of the size of the rendered book. */
export interface ReadingLocation {
  index: number;
  offset: number;
}

export interface TocEntry {
  label: string;
  /** Kept for books imported before source locations were introduced. */
  pageIndex: number;
  location?: ReadingLocation;
  depth?: number;
}

export interface ReaderAnnotation {
  id: string;
  kind: "bookmark" | "highlight" | "note" | "excerpt";
  location: ReadingLocation;
  endOffset?: number;
  quote?: string;
  title?: string;
  note?: string;
  tag?: string;
  color: "gold" | "moss" | "rose";
  createdAt?: number;
  updatedAt?: number;
}

export type ReaderPage =
  | { kind: "image"; src: string; alt?: string }
  | { kind: "text"; title?: string; text: string };

type BookContent =
  | { format: "pdf"; pdfBlob: Blob; faceCount: number }
  | { format: "cbz"; pdfBlob?: never; faceCount: number }
  | { format: Exclude<BookFormat, "pdf" | "cbz">; pdfBlob?: never; faceCount?: never };

interface BookFields {
  title: string;
  cover: string;
  pages: ReaderPage[];
  toc: TocEntry[];
}

export type BookMeta = BookFields & BookContent & {
  id: string;
  progress: number;
  bookmarks: number[];
  sourceFile: string;
  lastLocation?: ReadingLocation;
  lastReadAt?: number;
  annotations?: ReaderAnnotation[];
  readingSettings?: Partial<ReaderSettings>;
};

/** The shelf can render without loading the pages, images or PDF from IndexedDB. */
export interface BookSummary extends Pick<BookMeta, "id" | "title" | "cover" | "format" | "sourceFile" | "toc" |
  "progress" | "bookmarks" | "lastLocation" | "lastReadAt" | "annotations" | "readingSettings"> {
  contentInfo: { locationCount: number; imageOnly: boolean; blurb: string };
}

export type ShelfBook = BookMeta | BookSummary;

export type ParsedBook = BookFields & BookContent;

export const SUPPORTED_EXTENSIONS = [".pdf", ".epub", ".fb2", ".txt", ".cbz"] as const;

export function fileExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

export function imagePageUrls(pages: ReaderPage[]): string[] {
  return pages.flatMap((page) => (page.kind === "image" ? [page.src] : []));
}

export function isImageBook(book: Pick<BookMeta, "pages" | "pdfBlob"> | BookSummary): boolean {
  if ("contentInfo" in book) return book.contentInfo.imageOnly;
  if (book.pdfBlob) return false;
  return book.pages.length > 0 && book.pages.every((page) => page.kind === "image");
}

/** InteractiveBook `page` is a leaf index. PDF and image modes put two faces on each leaf. */
export function readingLeafCount(book: BookLocations): number {
  if ("contentInfo" in book) return Math.max(1, Math.ceil(book.contentInfo.locationCount / (book.format === "pdf" || book.contentInfo.imageOnly ? 2 : 1)));
  if (book.format === "pdf") {
    return Math.max(1, Math.ceil(book.faceCount / 2));
  }
  if (isImageBook(book)) {
    return Math.max(1, Math.ceil(book.pages.length / 2));
  }
  return Math.max(1, book.pages.length);
}

type BookLocations = (Pick<BookMeta, "pages"> & BookContent) | BookSummary;

/** PDF page or original text/image record count, before any reader pagination. */
export function locationCount(book: BookLocations): number {
  if ("contentInfo" in book) return book.contentInfo.locationCount;
  return Math.max(1, book.format === "pdf" ? book.faceCount : book.pages.length);
}

function boundedInteger(value: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0;
}

export function clampLocation(book: BookLocations, location: ReadingLocation): ReadingLocation {
  const index = boundedInteger(location.index, locationCount(book) - 1);
  if ("contentInfo" in book) return { index, offset: book.format === "pdf" || book.contentInfo.imageOnly ? 0 : boundedInteger(location.offset, Number.MAX_SAFE_INTEGER) };
  const page = book.format === "pdf" ? undefined : book.pages[index];
  const offset = page?.kind === "text" ? boundedInteger(location.offset, page.text.length) : 0;
  return { index, offset };
}

export function compareLocations(a: ReadingLocation, b: ReadingLocation): number {
  return a.index - b.index || a.offset - b.offset;
}

/** Convert an old InteractiveBook leaf index to its original content location. */
export function locationFromLeaf(book: BookLocations, leaf: number): ReadingLocation {
  const paired = book.format === "pdf" || isImageBook(book);
  return clampLocation(book, {
    index: boundedInteger(leaf, readingLeafCount(book) - 1) * (paired ? 2 : 1),
    offset: 0,
  });
}

/** Convert original content to the corresponding legacy leaf. */
export function locationToLeaf(book: BookLocations, location: ReadingLocation): number {
  const index = clampLocation(book, location).index;
  return book.format === "pdf" || isImageBook(book) ? Math.floor(index / 2) : index;
}

export function locationLabel(book: BookLocations, location: ReadingLocation): string {
  const { index } = clampLocation(book, location);
  if (book.format === "pdf" || isImageBook(book)) return `第 ${index + 1} 页`;
  return `正文片段 ${index + 1}`;
}

/** Earlier PDF parsers stored paired leaf indices, while earlier image parsers kept face indices. */
export function getTocLocation(book: BookLocations, entry: TocEntry): ReadingLocation {
  if (entry.location) return clampLocation(book, entry.location);
  if (book.format === "pdf") {
    const match = /^Page\s+(\d+)$/i.exec(entry.label.trim());
    if (match) return clampLocation(book, { index: Number(match[1]) - 1, offset: 0 });
    return locationFromLeaf(book, entry.pageIndex);
  }
  return clampLocation(book, { index: entry.pageIndex, offset: 0 });
}

export function chapterForLocation(book: BookLocations & { toc: TocEntry[] }, location: ReadingLocation): TocEntry | undefined {
  const target = clampLocation(book, location);
  let chapter: TocEntry | undefined;
  for (const entry of book.toc) {
    const start = getTocLocation(book, entry);
    if (compareLocations(start, target) > 0) continue;
    if (!chapter || compareLocations(start, getTocLocation(book, chapter)) >= 0) chapter = entry;
  }
  return chapter;
}

/** Older books are read without rewriting their stored bookmark records. */
export function getBookAnnotations(book: ShelfBook): ReaderAnnotation[] {
  if (book.annotations) return book.annotations;
  return [...new Set(book.bookmarks)].map((leaf) => ({
    id: `legacy-bookmark-${leaf}`,
    kind: "bookmark",
    color: "gold",
    location: locationFromLeaf(book, leaf),
  }));
}

export function initialReadingLocation(book: ShelfBook): ReadingLocation {
  if (book.lastLocation) return clampLocation(book, book.lastLocation);
  return locationFromLeaf(book, Math.round(book.progress * readingLeafCount(book)));
}

export function locationProgress(book: Pick<BookMeta, "pages"> & BookContent, location: ReadingLocation): number {
  const current = clampLocation(book, location);
  const count = locationCount(book);
  if (book.format === "pdf" || isImageBook(book)) {
    return (current.index + 1) / count;
  }
  const page = book.pages[current.index];
  const fraction = page?.kind === "text" && page.text.length > 0 ? current.offset / page.text.length : 0;
  return (current.index + fraction) / count;
}
