import { useEffect, useMemo, useRef, useState } from "react";
import { InteractiveBook } from "@w.ui/wui-react/media";
import type { BookPage } from "@w.ui/wui-react/media";
import type { BookMeta } from "@/domain/book";
import "@/features/shelf/components/ShelfBookPreview.css";

interface ShelfBookPreviewProps {
  book: BookMeta;
  onOpen: () => void;
}

// A shelf preview needs a closed cover only; the actual book is loaded by the reader.
const previewPages: BookPage[] = [{ pageNumber: 1, content: null }];

export function ShelfBookPreview({ book, onOpen }: ShelfBookPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");
  const [thickness, setThickness] = useState(20);
  const design = useMemo(() => ({
    frontCover: { image: book.cover, title: "", imagePosition: "center" },
    spine: { title: book.title, color: "#293b37", accentColor: "#d6bf83", jointArtwork: true },
    paper: { thickness },
    binding: { ribbon: false as const },
  }), [book.cover, book.title, thickness]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!visible || !element) return;

    // The card provides a stable keyboard target, including while this preview loads.
    const updateTrigger = () => {
      const trigger = element.querySelector<HTMLButtonElement>('[data-book-cover-trigger]');
      if (!trigger) return false;
      trigger.tabIndex = -1;
      return true;
    };
    if (updateTrigger()) return;
    const observer = new MutationObserver(() => {
      if (updateTrigger()) observer.disconnect();
    });
    observer.observe(element, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      setThickness(Math.max(6, Math.min(20, Math.round(entry.contentRect.width * .13))));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="shelf-book-preview">
      {visible && (
        <div className="shelf-book-preview__scene">
          <InteractiveBook
            className="shelf-book-preview__book"
            pages={previewPages}
            bookTitle={book.title}
            design={design}
            width="min(150px, 13cqw)"
            height="min(214px, 18.55cqw)"
            mode="single"
            defaultOpen={false}
            onOpenRequest={onOpen}
            enableKeyboard={false}
            enableSound={false}
            showNavigation={false}
            enable3DViewControls
            showViewControls={false}
            tilt={-7.75}
            rotation={-81}
            loadingContent={<div role="status" aria-label="正在准备书籍预览" />}
          />
        </div>
      )}
    </div>
  );
}
