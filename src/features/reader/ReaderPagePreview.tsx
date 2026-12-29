import { useEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";
import { clampLocation, type BookMeta, type ReadingLocation } from "@/domain/book";
import { usePdfDocument, usePdfThumbnail } from "@/features/reader/readerPdfResource";
import "@/features/reader/readerNavigation.css";

function useVisible() {
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      queueMicrotask(() => setVisible(true));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "120px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);
  return { ref, visible };
}

export function ReaderPagePreview({ book, location, className }: {
  book: BookMeta;
  location: ReadingLocation;
  className?: string;
}) {
  const target = clampLocation(book, location);
  const { ref, visible } = useVisible();
  const pdfBlob = book.format === "pdf" && visible ? book.pdfBlob : undefined;
  const { pdf, error } = usePdfDocument(pdfBlob);
  const thumbnail = usePdfThumbnail(pdfBlob, pdf, target.index);
  const page = book.pages[target.index];
  return (
    <span ref={ref} className={`reader-page-preview${className ? ` ${className}` : ""}`}>
      {book.format === "pdf" ? (
        thumbnail.url ? <img src={thumbnail.url} alt="" /> : (
          <span className="reader-page-preview-placeholder" aria-hidden="true">
            <FileText size={18} />
            <span>{error || thumbnail.failed ? "暂无预览" : `第 ${target.index + 1} 页`}</span>
          </span>
        )
      ) : page?.kind === "image" ? (
        visible ? <img src={page.src} loading="lazy" alt="" /> : <FileText size={18} aria-hidden="true" />
      ) : (
        <span className="reader-page-preview-text" aria-hidden="true">
          {page?.kind === "text" && (page.title || page.text) ? (
            <>
              {page.title && target.offset === 0 && <strong>{page.title}</strong>}
              <span>{page.text.slice(target.offset, target.offset + 140).trim() || page.text.slice(0, 140)}</span>
            </>
          ) : <FileText size={18} />}
        </span>
      )}
    </span>
  );
}
