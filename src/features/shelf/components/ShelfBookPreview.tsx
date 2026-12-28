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

function initialAngle(id: string) {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return { tilt: 3 + hash % 6, rotation: 16 + hash % 17 };
}

export function ShelfBookPreview({ book, onOpen }: ShelfBookPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");
  const angle = useMemo(() => initialAngle(book.id), [book.id]);
  const design = useMemo(() => ({
    frontCover: { image: book.cover, title: "", imagePosition: "center" },
    spine: { title: book.title, color: "#293b37", accentColor: "#d6bf83" },
    binding: { ribbon: false as const },
  }), [book.cover, book.title]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const placeholder = (
    <div className="shelf-book-preview__placeholder">
      <img src={book.cover} alt="" />
    </div>
  );

  return (
    <div ref={containerRef} className="shelf-book-preview">
      {visible ? (
        <InteractiveBook
          className="shelf-book-preview__book"
          pages={previewPages}
          bookTitle={book.title}
          design={design}
          width={150}
          height={214}
          mode="single"
          defaultOpen={false}
          onOpenRequest={onOpen}
          enableKeyboard={false}
          enableSound={false}
          showNavigation={false}
          enable3DViewControls
          showViewControls
          tilt={angle.tilt}
          rotation={angle.rotation}
          loadingContent={<div role="status" aria-label="正在准备书籍预览">{placeholder}</div>}
        />
      ) : placeholder}
    </div>
  );
}
