import React from "react";
import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import type { BookMeta } from "../../../domain/book";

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
      <button type="button" className="library-book-open" onClick={onOpen} aria-label={`打开 ${book.title}`}>
        <div className="library-book-cover">
          <span className="library-book-spine" aria-hidden="true" />
          <img className="library-book-cover-image" src={book.cover} alt="" />
        </div>
        <div className="library-book-details">
          <div className="library-book-title" title={book.title}>{book.title}</div>
          <div className="library-book-meta"><span>{format.toUpperCase()}</span><span>{progress > 0 ? `已读 ${progress}%` : "未开始"}</span></div>
          <div className="library-book-progress" aria-label={`阅读进度 ${progress}%`}>
            <div className="library-book-progress-track"><div className="library-book-progress-fill" style={{ width: `${progress}%` }} /></div>
          </div>
        </div>
      </button>
      <button type="button" onClick={onRemove} className="library-book-remove" aria-label={`从书架移除 ${book.title}`} title="从书架移除"><Trash2 size={16} /></button>
    </motion.div>
  );
};
