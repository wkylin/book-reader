export type BookFormat = "pdf" | "epub" | "fb2" | "txt" | "cbz";

export type ReaderPage =
  | { kind: "image"; src: string }
  | { kind: "text"; title?: string; text: string };

export interface BookMeta {
  id: string;
  title: string;
  cover: string;
  pages: ReaderPage[];
  progress: number;
  bookmarks: number[];
  toc: { label: string; pageIndex: number }[];
  sourceFile?: string;
  format?: BookFormat;
  /** Original PDF bytes. InteractiveBook renders these through pdfUrl. */
  pdfBlob?: Blob;
  /** Face count for PDF pages or CBZ images. Two faces make one InteractiveBook leaf. */
  faceCount?: number;
}

export interface ParsedBook {
  title: string;
  cover: string;
  pages: ReaderPage[];
  toc: { label: string; pageIndex: number }[];
  format: BookFormat;
  pdfBlob?: Blob;
  faceCount?: number;
}

export const SUPPORTED_EXTENSIONS = [".pdf", ".epub", ".fb2", ".txt", ".cbz"] as const;

export function fileExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

export function normalizePages(pages: unknown): ReaderPage[] {
  if (!Array.isArray(pages)) return [];
  return pages.flatMap((page) => {
    if (typeof page === "string") return [{ kind: "image" as const, src: page }];
    if (page && typeof page === "object" && "kind" in page) return [page as ReaderPage];
    return [];
  });
}

export function imagePageUrls(pages: ReaderPage[]): string[] {
  return pages.flatMap((page) => (page.kind === "image" ? [page.src] : []));
}

export function isImageBook(book: Pick<BookMeta, "pages" | "pdfBlob">): boolean {
  if (book.pdfBlob) return false;
  return book.pages.length > 0 && book.pages.every((page) => page.kind === "image");
}

/** InteractiveBook `page` is a leaf index. PDF and image modes put two faces on each leaf. */
export function readingLeafCount(book: Pick<BookMeta, "pages" | "pdfBlob" | "faceCount">): number {
  if (book.pdfBlob) {
    const faces = book.faceCount ?? 1;
    return Math.max(1, Math.ceil(faces / 2));
  }
  if (isImageBook(book)) {
    return Math.max(1, Math.ceil(book.pages.length / 2));
  }
  return Math.max(1, book.pages.length);
}
