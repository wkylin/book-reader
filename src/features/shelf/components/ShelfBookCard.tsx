import React from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Trash2 } from "lucide-react";
import type { BookMeta } from "@/domain/book";
import { ShelfBookPreview } from "@/features/shelf/components/ShelfBookPreview";

export const ShelfBookCard: React.FC<{
  book: BookMeta;
  onOpen: () => void;
  onRemove: () => void;
}> = ({ book, onOpen, onRemove }) => {
  const progress = Math.round(Math.min(1, Math.max(0, book.progress)) * 100);
  const format = book.format;
  return (
    <motion.div
      layoutId={`book-${book.id}`}
      className="library-book"
    >
      <ShelfBookPreview book={book} onOpen={onOpen} />
      <div className="library-book-details">
        <div className="library-book-meta"><span className="library-book-format">{format.toUpperCase()}</span><span>{progress > 0 ? `已读 ${progress}%` : "未开始"}</span></div>
        <div className="library-book-title" title={book.title}>{book.title}</div>
        <div className="library-book-progress" aria-label={`阅读进度 ${progress}%`}>
          <div className="library-book-progress-track"><div className="library-book-progress-fill" style={{ width: `${progress}%` }} /></div>
        </div>
        <button type="button" className="library-book-open" onClick={onOpen} aria-label={`打开 ${book.title}`}>
          打开阅读 <ArrowUpRight size={15} aria-hidden="true" />
        </button>
      </div>
      <button type="button" onClick={onRemove} className="library-book-remove" aria-label={`从书架移除 ${book.title}`} title="从书架移除"><Trash2 size={16} /></button>
    </motion.div>
  );
};
