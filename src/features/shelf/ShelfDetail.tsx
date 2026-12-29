import React from "react";
import { BookOpen, ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import { getBookAnnotations, locationCount, type BookMeta } from "@/domain/book";
import { formatLabel, readingPercent } from "@/features/shelf/shelfGeometry";

interface ShelfDetailProps {
  book: BookMeta;
  index: number;
  total: number;
  previewOpen: boolean;
  onPrev: () => void;
  onNext: () => void;
  onTogglePreview: () => void;
  onRead: () => void;
}

export const ShelfDetail: React.FC<ShelfDetailProps> = ({
  book,
  index,
  total,
  previewOpen,
  onPrev,
  onNext,
  onTogglePreview,
  onRead,
}) => {
  const percent = readingPercent(book.progress);
  const facts = [`共 ${locationCount(book)} 页`];
  const bookmarkCount = getBookAnnotations(book).filter((entry) => entry.kind === "bookmark").length;
  if (bookmarkCount > 0) facts.push(`${bookmarkCount} 枚书签`);

  return (
    <section className="shelf-detail" aria-label="当前选中的书">
      <div className="shelf-detail-info">
        <div className="shelf-detail-kicker">
          <span className="shelf-detail-format">{formatLabel(book.format)}</span>
          <span className="shelf-detail-facts">{facts.join(" · ")}</span>
        </div>
        <h3 className="shelf-detail-title" title={book.title}>{book.title}</h3>
      </div>
      <div className="shelf-detail-controls">
        <span className="shelf-detail-index" title={`第 ${index + 1} 本，共 ${total} 本`}>
          {index + 1} / {total}
        </span>
        <button
          type="button"
          className="shelf-detail-arrow"
          onClick={onPrev}
          disabled={index <= 0}
          aria-label="上一本书"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="shelf-detail-arrow"
          onClick={onNext}
          disabled={index >= total - 1}
          aria-label="下一本书"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`shelf-detail-toggle${previewOpen ? " is-open" : ""}`}
          onClick={onTogglePreview}
          aria-expanded={previewOpen}
          title={previewOpen ? `关上《${book.title}》的预览` : `打开《${book.title}》看看内页`}
        >
          {previewOpen ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
          <span>{previewOpen ? "关闭" : "打开"}</span>
        </button>
        <button
          type="button"
          className="shelf-detail-open"
          onClick={onRead}
          title={`阅读《${book.title}》`}
        >
          <BookOpen size={15} aria-hidden="true" />
          <span>阅读</span>
        </button>
      </div>
      <div className="shelf-detail-progress">
        <span className="shelf-detail-progress-label">阅读进度 <strong>{percent}%</strong></span>
        <div
          className="shelf-detail-track"
          role="progressbar"
          aria-label={`《${book.title}》阅读进度`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>
    </section>
  );
};
