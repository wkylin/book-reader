import React, { useRef } from "react";
import { Trash2 } from "lucide-react";
import type { BookMeta } from "@/domain/book";
import { ShelfBookPreview } from "@/features/shelf/components/ShelfBookPreview";
import type { BookTransitionOrigin } from "@/app/bookTransition";

export const ShelfBookCard: React.FC<{
  book: BookMeta;
  onOpen: (origin: BookTransitionOrigin | null) => void;
  onRemove: () => void;
}> = ({ book, onOpen, onRemove }) => {
  const volumeRef = useRef<HTMLDivElement>(null);
  const openFromShelf = () => {
    const rect = volumeRef.current?.getBoundingClientRect();
    onOpen(rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null);
  };
  return (
    <article
      className="library-book"
      role="listitem"
    >
      <div ref={volumeRef} className="library-book-volume">
        <ShelfBookPreview book={book} onOpen={openFromShelf} />
        <button type="button" className="library-book-open" onClick={openFromShelf} aria-label={`打开 ${book.title}`} />
        <button type="button" onClick={onRemove} className="library-book-remove" aria-label={`从书架移除 ${book.title}`} title="从书架移除"><Trash2 size={14} aria-hidden="true" /></button>
      </div>
    </article>
  );
};
