import React, { useEffect, useMemo, useRef, useState } from "react";
import { InteractiveBook } from "@w.ui/wui-react/media";
import type { BookPage, InteractiveBookHandle } from "@w.ui/wui-react/media";
import "@/features/reader/reader.css";
import { imagePageUrls, isImageBook, type BookMeta, type ReaderPage } from "@/domain/book";
import { DEFAULT_BOOK_ASPECT, fitBookPage, pageAspectFromImage } from "@/features/reader/bookPageLayout";
import { useReaderStore } from "@/store/readerStore";
import { renderPdfCover } from "@/parsers/pdf";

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
  if (loaded?.cover === cover) return loaded.aspect;
  // Keep the existing aspect while a replacement cover (e.g. the on-open PDF
  // cover upgrade) decodes, so the interactive book is never unmounted mid-read.
  return loaded?.aspect ?? null;
}

/**
 * Older imports stored a small PDF cover (rendered at 0.6x). The reader's 3D
 * hardcover stretches that image to the on-screen page size, so swap in a
 * sharper render on demand for those books.
 */
function useReaderCover(book: BookMeta) {
  const [upgraded, setUpgraded] = useState<{ source: string; value: string } | null>(null);
  const updateBookCover = useReaderStore((state) => state.updateBookCover);
  useEffect(() => {
    if (book.format !== "pdf" || !book.pdfBlob) return;
    const pdfBlob = book.pdfBlob;
    let cancelled = false;
    const image = new Image();
    image.onload = async () => {
      if (cancelled || image.naturalWidth >= 800) return;
      try {
        const next = await renderPdfCover(pdfBlob);
        if (!cancelled) {
          setUpgraded({ source: book.cover, value: next });
          updateBookCover(book.id, next);
        }
      } catch (error) {
        console.warn("Failed to prepare a sharper PDF cover", error);
      }
    };
    image.src = book.cover;
    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
    };
  }, [book.cover, book.format, book.id, book.pdfBlob, updateBookCover]);
  return upgraded?.source === book.cover ? upgraded.value : book.cover;
}

export const BookRenderer: React.FC<{
  book: BookMeta;
  pageIndex: number;
  onPageChange: (p: number) => void;
  onReady: () => void;
  flipRequest?: { page: number; nonce: number } | null;
}> = ({ book, pageIndex, onPageChange, onReady, flipRequest = null }) => {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const bookRef = useRef<InteractiveBookHandle>(null);
  const [initialPage] = useState(pageIndex);
  const appliedFlipRef = useRef(0);
  const [interactiveReady, setInteractiveReady] = useState(false);
  const pdfUrl = useObjectUrl(book.pdfBlob);
  const pageAspect = usePdfPageAspect(book.format === "pdf" ? book.cover : null);
  const readerCover = useReaderCover(book);
  const pageImages = useMemo(() => (
    isImageBook({ pages: book.pages, pdfBlob: book.pdfBlob }) ? imagePageUrls(book.pages) : undefined
  ), [book.pages, book.pdfBlob]);
  const bookPages = useMemo(() => toBookPages(book.pages), [book.pages]);
  const design = useMemo(() => ({
    frontCover: { image: readerCover, title: "" },
    spine: { title: book.title, jointArtwork: true },
    paper: book.format === "pdf" ? { mediaLayout: "full" as const, mediaFit: "contain" as const } : undefined,
  }), [readerCover, book.title, book.format]);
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
      setInteractiveReady(true);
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

  useEffect(() => {
    if (!flipRequest || !interactiveReady || appliedFlipRef.current === flipRequest.nonce) return;
    appliedFlipRef.current = flipRequest.nonce;
    bookRef.current?.flipTo(flipRequest.page);
  }, [flipRequest, interactiveReady]);

  return (
    <div ref={ref} className="h-full w-full min-h-0">
      {book.pdfBlob && !pdfUrl ? (
        <span className="sr-only" role="status">正在载入书籍</span>
      ) : pageSize ? (
        <InteractiveBook
          ref={bookRef}
          className="reading-book"
          pages={bookPages}
          pdfUrl={pdfUrl}
          pageImages={pdfUrl ? undefined : pageImages}
          defaultPage={initialPage}
          onPageChange={onPageChange}
          bookTitle={book.title}
          design={design}
          defaultOpen
          showNavigation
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
