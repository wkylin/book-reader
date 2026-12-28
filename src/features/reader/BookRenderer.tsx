import React, { useEffect, useMemo, useRef, useState } from "react";
import { InteractiveBook } from "@w.ui/wui-react/media";
import type { BookPage } from "@w.ui/wui-react/media";
import "@/features/reader/reader.css";
import { imagePageUrls, isImageBook, type BookMeta, type ReaderPage } from "@/domain/book";
import { DEFAULT_BOOK_ASPECT, fitBookPage, pageAspectFromImage } from "@/features/reader/bookPageLayout";

function useObjectUrl(blob?: Blob) {
  const [resource, setResource] = useState<{ blob: Blob; url: string }>();
  useEffect(() => {
    if (!blob) return;
    const next = URL.createObjectURL(blob);
    // The URL is an external browser resource and must be created and revoked by the effect.
    // oxlint-disable-next-line react/set-state-in-effect
    setResource({ blob, url: next });
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return resource && resource.blob === blob ? resource.url : undefined;
}

function toBookPages(pages: ReaderPage[]): BookPage[] {
  if (pages.length === 0) {
    return [{ pageNumber: 1, content: null }];
  }
  return pages.map((page, idx) => ({
    pageNumber: idx + 1,
    content:
      page.kind === "image" ? (
        <div className="book-image-page">
          <img src={page.src} alt={`page ${idx + 1}`} />
        </div>
      ) : (
        <div className="book-text-page">
          {page.title && <h3>{page.title}</h3>}
          <p>{page.text}</p>
        </div>
      ),
  }));
}

function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      setSize({ width: el.clientWidth, height: el.clientHeight });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, size };
}

function usePdfPageAspect(cover: string | null) {
  const [loaded, setLoaded] = useState<{ cover: string; aspect: number } | null>(null);
  useEffect(() => {
    if (!cover) return;
    const image = new Image();
    image.onload = () => {
      setLoaded({ cover, aspect: pageAspectFromImage(image.naturalWidth, image.naturalHeight) });
    };
    image.onerror = () => setLoaded({ cover, aspect: DEFAULT_BOOK_ASPECT });
    image.src = cover;
    return () => { image.onload = null; image.onerror = null; };
  }, [cover]);
  if (!cover) return DEFAULT_BOOK_ASPECT;
  return loaded?.cover === cover ? loaded.aspect : null;
}

export const BookRenderer: React.FC<{
  book: BookMeta;
  pageIndex: number;
  onPageChange: (p: number) => void;
  onReady: () => void;
}> = ({ book, pageIndex, onPageChange, onReady }) => {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const pdfUrl = useObjectUrl(book.pdfBlob);
  const pageAspect = usePdfPageAspect(book.format === "pdf" ? book.cover : null);
  const pageImages = useMemo(() => (
    isImageBook({ pages: book.pages, pdfBlob: book.pdfBlob }) ? imagePageUrls(book.pages) : undefined
  ), [book.pages, book.pdfBlob]);
  const bookPages = useMemo(() => toBookPages(book.pages), [book.pages]);
  const design = useMemo(() => ({
    frontCover: { image: book.cover, title: "", imagePosition: "center" },
    spine: { title: book.title, jointArtwork: true },
    paper: book.format === "pdf" ? { mediaLayout: "full" as const, mediaFit: "contain" as const } : undefined,
  }), [book.cover, book.title, book.format]);
  const pageSize = pageAspect === null ? null : fitBookPage(size.width, size.height, pageAspect);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      observer.disconnect();
      clearTimeout(timeout);
      container.removeEventListener("load", check, true);
      onReady();
    };
    const check = () => {
      const reader = container.querySelector<HTMLElement>(".reading-book");
      if (!reader) return;
      // A failed PDF should reveal its error instead of keeping the cover on screen.
      if (reader.querySelector('[class*="emptyState--"] strong')) return finish();
      if (reader.dataset.bookPaginationReady !== "true" || reader.dataset.bookView !== "pages" ||
          reader.hasAttribute("data-book-loading") || !reader.querySelector('[data-interactive-book-viewport][data-book-open="true"]')) return;
      if (book.format === "pdf" || pageImages) {
        const images = reader.querySelectorAll<HTMLImageElement>('[class*="pageImage--"] img');
        if (![...images].some((image) => image.complete && image.naturalWidth > 0)) return;
      }
      finish();
    };
    const observer = new MutationObserver(check);
    observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-book-pagination-ready", "data-book-view", "data-book-loading", "data-book-open", "src"] });
    container.addEventListener("load", check, true);
    // Fall back to the component's own loading/error UI for unusually slow books.
    const timeout = setTimeout(finish, 5000);
    check();
    return () => {
      observer.disconnect();
      clearTimeout(timeout);
      container.removeEventListener("load", check, true);
    };
  }, [book.format, onReady, pageImages, ref]);

  return (
    <div ref={ref} className="h-full w-full min-h-0">
      {book.pdfBlob && !pdfUrl ? (
        <span className="sr-only" role="status">正在载入书籍</span>
      ) : pageSize ? (
        <InteractiveBook
          className="reading-book"
          pages={bookPages}
          pdfUrl={pdfUrl}
          pageImages={pdfUrl ? undefined : pageImages}
          page={pageIndex}
          onPageChange={onPageChange}
          bookTitle={book.title}
          design={design}
          defaultOpen
          showNavigation
          enableKeyboard={false}
          openTilt={0}
          showOpenTiltControl
          loadingContent={<span className="sr-only" role="status">正在载入书籍</span>}
          width={pageSize.width}
          height={pageSize.height}
        />
      ) : null}
    </div>
  );
}

