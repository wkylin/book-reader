export type BookFormat = "pdf" | "epub" | "fb2" | "txt" | "cbz";

export type ReaderPage =
  | { kind: "image"; src: string }
  | { kind: "text"; title?: string; text: string };

type BookContent =
  | { format: "pdf"; pdfBlob: Blob; faceCount: number }
  | { format: "cbz"; pdfBlob?: never; faceCount: number }
  | { format: Exclude<BookFormat, "pdf" | "cbz">; pdfBlob?: never; faceCount?: never };

interface BookFields {
  title: string;
  cover: string;
  pages: ReaderPage[];
  toc: { label: string; pageIndex: number }[];
}

export type BookMeta = BookFields & BookContent & {
  id: string;
  progress: number;
  bookmarks: number[];
  sourceFile: string;
};

export type ParsedBook = BookFields & BookContent;

export const SUPPORTED_EXTENSIONS = [".pdf", ".epub", ".fb2", ".txt", ".cbz"] as const;

export function fileExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

export function imagePageUrls(pages: ReaderPage[]): string[] {
  return pages.flatMap((page) => (page.kind === "image" ? [page.src] : []));
}

export function isImageBook(book: Pick<BookMeta, "pages" | "pdfBlob">): boolean {
  if (book.pdfBlob) return false;
  return book.pages.length > 0 && book.pages.every((page) => page.kind === "image");
}

/** InteractiveBook `page` is a leaf index. PDF and image modes put two faces on each leaf. */
export function readingLeafCount(book: Pick<BookMeta, "pages"> & BookContent): number {
  if (book.format === "pdf") {
    return Math.max(1, Math.ceil(book.faceCount / 2));
  }
  if (isImageBook(book)) {
    return Math.max(1, Math.ceil(book.pages.length / 2));
  }
  return Math.max(1, book.pages.length);
}
