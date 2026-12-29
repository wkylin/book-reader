import type { BookMeta, ReaderAnnotation, ReadingLocation, ReaderPage } from "../../domain/book.ts";

/** The book component counts code points, while text selections use UTF-16. */
export function toBookPosition(book: Pick<BookMeta, "pages">, location: ReadingLocation): ReadingLocation {
  const page = book.pages[location.index];
  if (page?.kind !== "text" || location.offset === 0) return { index: location.index, offset: 0 };
  return {
    index: location.index,
    offset: Array.from(page.title ?? "").length + Array.from(page.text.slice(0, location.offset)).length,
  };
}

export function fromBookPosition(book: Pick<BookMeta, "pages">, location: ReadingLocation): ReadingLocation {
  const page = book.pages[location.index];
  if (page?.kind !== "text") return { index: location.index, offset: 0 };
  const textOffset = Math.max(0, location.offset - Array.from(page.title ?? "").length);
  return { index: location.index, offset: Array.from(page.text).slice(0, textOffset).join("").length };
}

export interface ReaderParagraph {
  start: number;
  text: string;
  separator: string;
}

/** Preserve paragraph separators so every character keeps its source offset. */
export function splitReaderParagraphs(text: string): ReaderParagraph[] {
  const paragraphs: ReaderParagraph[] = [];
  let start = 0;
  for (const match of text.matchAll(/\n{2,}/g)) {
    const index = match.index;
    paragraphs.push({ start, text: text.slice(start, index), separator: match[0] });
    start = index + match[0].length;
  }
  paragraphs.push({ start, text: text.slice(start), separator: "" });
  return paragraphs;
}

export function textAnnotations(page: ReaderPage, index: number, annotations: readonly ReaderAnnotation[]) {
  if (page.kind !== "text") return [];
  return annotations.filter((annotation) => (annotation.kind === "highlight" || annotation.kind === "note") &&
    annotation.location.index === index &&
    annotation.endOffset !== undefined &&
    annotation.endOffset > annotation.location.offset);
}

interface TextRun {
  start: number;
  text: string;
  annotation?: ReaderAnnotation;
  note?: ReaderAnnotation;
}

/** Partition overlapping highlights into ordinary text spans, without moving any anchor. */
export function highlightedText(text: string, offset: number, annotations: readonly ReaderAnnotation[]): TextRun[] {
  const end = offset + text.length;
  const bounds = new Set([offset, end]);
  const intersecting = annotations.filter((annotation) =>
    annotation.location.offset < end && (annotation.endOffset ?? 0) > offset);
  for (const annotation of intersecting) {
    bounds.add(Math.max(offset, annotation.location.offset));
    bounds.add(Math.min(end, annotation.endOffset ?? end));
  }
  const sorted = [...bounds].sort((a, b) => a - b);
  return sorted.slice(0, -1).map((start, index) => ({
    start,
    text: text.slice(start - offset, sorted[index + 1] - offset),
    annotation: intersecting.findLast((annotation) => annotation.kind === "highlight" &&
      annotation.location.offset <= start && (annotation.endOffset ?? 0) > start),
    note: intersecting.findLast((annotation) => annotation.kind === "note" &&
      annotation.location.offset <= start && (annotation.endOffset ?? 0) > start),
  }));
}
