import React, { useEffect, useMemo, useRef, useState } from "react";
import { InteractiveBook } from "@w.ui/wui-react/media";
import type { BookPage } from "@w.ui/wui-react/media";
import "@w.ui/wui-react/style.css";
import type { ShelfBook } from "@/domain/book";
import type { CoverPalette } from "@/features/shelf/coverPalette";
import type { ShelfBookAngle } from "@/features/shelf/shelfGeometry";
import "./ShelfBook3D.css";

const SHELF_BOOK_PAGES: BookPage[] = [{ pageNumber: 1, content: null }];

export interface ShelfBook3DProps {
  book: ShelfBook;
  palette: CoverPalette;
  width: number;
  height: number;
  spineWidth: number;
  angle: ShelfBookAngle;
  onOpenRequest: () => void;
  onDragStart?: () => void;
  onReadyChange?: (ready: boolean) => void;
}

/**
 * The selected shelf book in InteractiveBook's closed 3D state. It stays a
 * separate lazy chunk so the shelf's initial render never has to download
 * Three.js; the flat CSS cover remains visible until this scene is ready.
 */
export function ShelfBook3D({
  book, palette, width, height, spineWidth, angle, onOpenRequest, onDragStart, onReadyChange,
}: ShelfBook3DProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const readyChangeRef = useRef(onReadyChange);

  useEffect(() => {
    readyChangeRef.current = onReadyChange;
  }, [onReadyChange]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const read = () => {
      const root = wrapper.querySelector<HTMLElement>("[data-interactive-book]");
      setReady(root?.getAttribute("data-book-pagination-ready") === "true");
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(wrapper, { subtree: true, attributes: true, attributeFilter: ["data-book-pagination-ready"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    readyChangeRef.current?.(ready);
  }, [ready]);

  useEffect(() => () => {
    readyChangeRef.current?.(false);
  }, []);

  const design = useMemo(() => ({
    frontCover: {
      image: book.cover,
      title: "",
      color: palette.base,
    },
    backCover: {
      title: book.title,
      color: palette.base,
      titleColor: palette.ink,
      accentColor: palette.accent,
    },
    spine: {
      title: book.title,
      color: palette.base,
      textColor: palette.ink,
      accentColor: palette.accent,
      jointArtwork: "cover" as const,
    },
    binding: {
      // Match the flat CSS shelf book: same board face size and spine depth,
      // no overhang, bow or ribbon.
      overhang: 0,
      boardThickness: 1,
      jointWidth: 3,
      spine: "flat" as const,
      ribbon: false,
    },
    paper: {
      thickness: Math.max(6, Math.min(64, Math.round(spineWidth) - 2)),
    },
  }), [book.cover, book.title, palette.base, palette.ink, palette.accent, spineWidth]);

  const stopPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
  };
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // Keep the shelf's horizontal book-drag gesture away from the rotating cover.
    event.stopPropagation();
    onDragStart?.();
  };

  return (
    <div
      ref={wrapperRef}
      className={`shelf-book-3d${ready ? " is-ready" : ""}`}
      onPointerDown={handlePointerDown}
      onPointerMove={stopPointer}
      onPointerUp={stopPointer}
      onPointerCancel={stopPointer}
      onClick={(event) => event.stopPropagation()}
    >
      <InteractiveBook
        className="shelf-3d-book"
        bookTitle={book.title}
        pages={SHELF_BOOK_PAGES}
        design={design}
        width={width}
        height={height}
        mode="single"
        open={false}
        onOpenRequest={onOpenRequest}
        tilt={angle.tilt}
        rotation={angle.rotation}
        showViewControls={false}
        showNavigation={false}
        showReadingSettings={false}
        showCornerFlip={false}
        enableSound={false}
        enableKeyboard={false}
        loadingContent={null}
      />
    </div>
  );
}

export default ShelfBook3D;
