import React, { useEffect, useRef, useState } from "react";
import { InteractiveBook } from "@w.ui/wui-react/media";
import type { BookPage } from "@w.ui/wui-react/media";
import "@/features/reader/reader.css";
import { imagePageUrls, isImageBook, type BookMeta, type ReaderPage } from "@/domain/book";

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

export const BookRenderer: React.FC<{
  book: BookMeta;
  pageIndex: number;
  onPageChange: (p: number) => void;
}> = ({ book, pageIndex, onPageChange }) => {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const pdfUrl = useObjectUrl(book.pdfBlob);
  const pageImages = isImageBook(book) ? imagePageUrls(book.pages) : undefined;
  const bookPages = toBookPages(book.pages);
  const pageSize = fitBookPage(size.width, size.height);

  return (
    <div ref={ref} className="h-full w-full min-h-0">
      {book.pdfBlob && !pdfUrl ? (
        <div className="text-amber-100">Loading PDF...</div>
      ) : pageSize ? (
        <InteractiveBook
          pages={bookPages}
          pdfUrl={pdfUrl}
          pageImages={pdfUrl ? undefined : pageImages}
          page={pageIndex}
          onPageChange={onPageChange}
          bookTitle={book.title}
          defaultOpen
          showNavigation
          enableKeyboard={false}
          width={pageSize.width}
          height={pageSize.height}
        />
      ) : null}
    </div>
  );
}

function fitBookPage(containerWidth: number, containerHeight: number) {
  if (containerWidth <= 0 || containerHeight <= 0) return null;
  const aspect = 350 / 500;
  // InteractiveBook reserves 32px above and 128px below the page for its controls.
  // Keep a usable minimum and let the reader scroll on very short screens.
  const maxHeight = Math.max(220, containerHeight - 160);
  const maxWidth = containerWidth >= 760
    ? Math.max(180, Math.floor((containerWidth - 96) / 2))
    : Math.max(180, containerWidth - 40);
  const width = Math.min(maxWidth, Math.round(maxHeight * aspect));
  return { width, height: Math.round(width / aspect) };
}

