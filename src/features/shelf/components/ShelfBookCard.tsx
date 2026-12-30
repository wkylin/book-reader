import React, { useMemo, useRef, useState } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import type { ShelfBook } from "@/domain/book";
import type { BookTransitionOrigin } from "@/app/bookTransition";
import { useCoverPalette } from "@/features/shelf/coverPalette";
import { bookBlurb, bookPreviewMeta, shelfReadLabel } from "@/features/shelf/bookPreview";
import {
  formatLabel, selectedBookProjection, SHELF_SELECTED_ANGLE, shelfBookShape,
  type ShelfBookAngle, type ShelfGeometry,
} from "@/features/shelf/shelfGeometry";
import "@/features/shelf/components/ShelfBookCard.css";

const ShelfBook3D = React.lazy(() => import("./ShelfBook3D"));

interface ShelfBookCardProps {
  book: ShelfBook;
  geometry: ShelfGeometry;
  sample: boolean;
  active: boolean;
  previewOpen: boolean;
  sceneAngle?: ShelfBookAngle;
  onReadActive?: () => void;
  onSceneRotation?: (angle: ShelfBookAngle | null) => void;
  onSceneReadyChange?: (ready: boolean) => void;
  onSelect: () => void;
  onPreview: () => void;
  onRead: (origin: BookTransitionOrigin | null) => void;
  onRemove?: () => void;
}

export const ShelfBookCard: React.FC<ShelfBookCardProps> = ({
  book,
  geometry,
  sample,
  active,
  previewOpen,
  sceneAngle,
  onReadActive,
  onSceneRotation,
  onSceneReadyChange,
  onSelect,
  onPreview,
  onRead,
  onRemove,
}) => {
  const previewCoverRef = useRef<HTMLDivElement>(null);
  const [coverFailed, setCoverFailed] = useState(false);
  const palette = useCoverPalette(book);
  const shape = useMemo(() => shelfBookShape(book), [book]);
  const projection = selectedBookProjection(geometry, shape.spineScale);
  const showCover = Boolean(book.cover) && !coverFailed;
  const format = formatLabel(book.format);
  const isPreview = active && previewOpen;

  const handleTrigger = () => {
    if (active) {
      if (onReadActive) onReadActive();
      else onPreview();
    }
    else onSelect();
  };

  const openFromSpread = () => {
    const rect = previewCoverRef.current?.getBoundingClientRect();
    onRead(rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null);
  };

  const style = {
    "--spine-scale": shape.spineScale,
    "--book-perspective": `${projection.perspective}px`,
    "--selected-angle": `${SHELF_SELECTED_ANGLE}deg`,
    "--selected-binding": `${projection.spineWidth}px`,
    "--selected-width": `${projection.width}px`,
    "--book-height": active ? "1" : String(shape.heightScale),
    "--spine-base": palette.base,
    "--spine-highlight": palette.highlight,
    "--spine-shadow": palette.shadow,
    "--spine-accent": palette.accent,
    "--spine-ink": palette.ink,
  } as React.CSSProperties;

  return (
    <div
      className={`shelf-book${active ? " is-active" : ""}${isPreview ? " is-preview" : ""}${book.progress > 0 ? " has-progress" : ""}`}
      role="listitem"
      data-book-id={book.id}
      style={style}
    >
      <button
        type="button"
        className="shelf-book-trigger"
        onClick={handleTrigger}
        aria-label={active ? `阅读 ${book.title}` : `查看 ${book.title}`}
        aria-hidden={isPreview || undefined}
        tabIndex={isPreview ? -1 : 0}
        title={active ? `打开《${book.title}》阅读` : `抽出《${book.title}》看看`}
      >
        <span className="shelf-book-solid" aria-hidden="true">
          <span className="shelf-book-spine">
            <span className="shelf-book-spine-title">{book.title}</span>
            <span className="shelf-book-spine-foot">{format}</span>
          </span>
          <span className="shelf-book-cover">
            {showCover ? (
              <img
                className="shelf-book-cover-art"
                src={book.cover}
                alt=""
                draggable={false}
                onError={() => setCoverFailed(true)}
              />
            ) : (
              <span className="shelf-book-cover-fallback">
                <strong>{book.title}</strong>
                <small>{format} · 栖页藏书</small>
              </span>
            )}
          </span>
        </span>
      </button>
      {active && sceneAngle && (
        <React.Suspense fallback={null}>
          <ShelfBook3D
            book={book}
            palette={palette}
            width={geometry.coverWidth}
            height={geometry.coverHeight}
            spineWidth={geometry.spineWidth * shape.spineScale}
            angle={sceneAngle}
            onOpenRequest={() => { if (onReadActive) onReadActive(); else onPreview(); }}
            onRotation={onSceneRotation}
            onReadyChange={onSceneReadyChange}
          />
        </React.Suspense>
      )}
      <div
        className="shelf-book-spread"
        role="group"
        aria-label={`《${book.title}》预览`}
        aria-hidden={!isPreview}
      >
        <div ref={previewCoverRef} className="shelf-preview-cover">
          {showCover ? (
            <img src={book.cover} alt="" draggable={false} onError={() => setCoverFailed(true)} />
          ) : (
            <span className="shelf-preview-cover-fallback">
              <strong>{book.title}</strong>
              <small>{format} · 栖页藏书</small>
            </span>
          )}
        </div>
        <div className="shelf-preview-page">
          <div className="shelf-preview-copy">
            <p className="shelf-preview-meta">{isPreview && bookPreviewMeta(book)}</p>
            <h3 className="shelf-preview-title">{book.title}</h3>
            <p className="shelf-preview-blurb">{isPreview && bookBlurb(book)}</p>
          </div>
          <button
            type="button"
            className="shelf-preview-read"
            onClick={openFromSpread}
            tabIndex={isPreview ? 0 : -1}
          >
            <span>{shelfReadLabel(book, sample)}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
      {onRemove && <button
        type="button"
        className="shelf-book-remove"
        onClick={onRemove}
        aria-label={`从书架移除 ${book.title}`}
        title="从书架移除"
      >
        <Trash2 size={13} aria-hidden="true" />
      </button>}
    </div>
  );
};
