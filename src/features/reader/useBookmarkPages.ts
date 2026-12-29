import { useLayoutEffect, useState, type RefObject } from "react";
import type { BookMeta, ReadingLocation } from "@/domain/book";
import { fromBookPosition } from "./readerContent";

export interface BookmarkPage {
  host: HTMLElement;
  side: "left" | "right";
  start: ReadingLocation;
  endOffset: number;
}

export function containsLocation(page: BookmarkPage, location: ReadingLocation) {
  return page.start.index === location.index && page.start.offset <= location.offset && location.offset < page.endOffset;
}

const openPages = '.reading-book[data-book-view="pages"][data-book-pagination-ready="true"]:not([data-book-loading], [data-book-preview-pending], [aria-busy="true"])';
const visibleBook = '[data-book-preview-surface]:not([data-book-closing], [inert])';

function visibleBookmarkPages(stage: HTMLElement, pages: BookMeta["pages"]): BookmarkPage[] {
  const flip = stage.querySelector(`${openPages} [data-book-open="true"] ${visibleBook} .bookFlipStage`);
  if (!flip) return [];
  const result: BookmarkPage[] = [];
  // Keep ribbons on every face currently laid out by the flip engine: the
  // settled spread, both sides of a turning leaf and the destination spread
  // that shows through as the sheet lifts. A single-page fold clones the front
  // face for its flap (pointer-events: none) and already strips its ribbon copy.
  for (const sheet of flip.querySelectorAll<HTMLElement>(":scope > *")) {
    if (sheet.style.display === "none" || sheet.style.pointerEvents === "none") continue;
    const host = sheet.querySelector<HTMLElement>(":scope > .bookFlipContent");
    const face = host?.querySelector<HTMLElement>(":scope > [data-book-source-index]");
    if (!host || !face) continue;
    const { bookSourceIndex, bookSourceOffset, bookSourceEnd } = face.dataset;
    const index = Number(bookSourceIndex);
    if (!Number.isInteger(index)) continue;
    const start = fromBookPosition({ pages }, { index, offset: Number(bookSourceOffset ?? 0) });
    const page = pages[index];
    let endOffset = Infinity;
    if (bookSourceEnd && page?.kind === "text") {
      const end = fromBookPosition({ pages }, { index, offset: Number(bookSourceEnd) }).offset;
      if (end < page.text.length) endOffset = end;
    }
    result.push({ host, start, endOffset, side: sheet.classList.contains("--left") ? "left" : "right" });
  }
  return result;
}

// The flip engine owns the physical sheets. Portals follow their transforms and
// scrolling in CSS, so only changes to the displayed faces need observation.
export function useBookmarkPages(stageRef: RefObject<HTMLDivElement | null>, pages: BookMeta["pages"]) {
  const [visible, setVisible] = useState<BookmarkPage[]>([]);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      const next = visibleBookmarkPages(stage, pages);
      setVisible(previous => previous.length === next.length && previous.every((old, i) =>
        old.host === next[i].host && old.side === next[i].side && old.start.index === next[i].start.index &&
        old.start.offset === next[i].start.offset && old.endOffset === next[i].endOffset
      ) ? previous : next);
    };
    const observer = new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(sync); });
    observer.observe(stage, { subtree: true, childList: true, attributes: true,
      attributeFilter: ["aria-hidden", "aria-busy", "data-book-view", "data-book-pagination-ready", "data-book-loading",
        "data-book-preview-pending", "data-book-animating", "data-book-open", "data-book-closing", "inert",
        "data-book-source-face", "data-book-source-offset", "data-book-source-end", "data-book-source-index"],
    });
    sync();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [stageRef, pages]);
  return visible;
}
