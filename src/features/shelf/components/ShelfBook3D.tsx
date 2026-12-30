import React, { useEffect, useMemo, useRef, useState } from "react";
import { InteractiveBook } from "@w.ui/wui-react/media";
import type { BookPage } from "@w.ui/wui-react/media";
import "@w.ui/wui-react/style.css";
import type { ShelfBook } from "@/domain/book";
import type { CoverPalette } from "@/features/shelf/coverPalette";
import type { ShelfBookAngle } from "@/features/shelf/shelfGeometry";
import { trackShelfCoverHitArea } from "./shelfCoverHitArea";
import "./ShelfBook3D.css";

const SHELF_BOOK_PAGES: BookPage[] = [{ pageNumber: 1, content: null }];
const TOUCH_DRAG_SLOP = 8;

export interface ShelfBook3DProps {
  book: ShelfBook;
  palette: CoverPalette;
  width: number;
  height: number;
  spineWidth: number;
  angle: ShelfBookAngle;
  onOpenRequest: () => void;
  /** A drag starts with null and ends with the book's settled angle. */
  onRotation?: (angle: ShelfBookAngle | null) => void;
  onReadyChange?: (ready: boolean) => void;
}

/**
 * The selected shelf book in InteractiveBook's closed 3D state. It stays a
 * separate lazy chunk so the shelf's initial render never has to download
 * Three.js; the flat CSS cover remains visible until this scene is ready.
 */
export function ShelfBook3D({
  book, palette, width, height, spineWidth, angle, onOpenRequest, onRotation, onReadyChange,
}: ShelfBook3DProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const coverTouch = useRef<{
    x: number; y: number; intent: "pending" | "rotate" | "native";
  } | null>(null);
  const [ready, setReady] = useState(false);
  const readyChangeRef = useRef(onReadyChange);

  useEffect(() => {
    if (ready && wrapperRef.current) return trackShelfCoverHitArea(wrapperRef.current);
  }, [ready]);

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
    const observer = new MutationObserver((changes) => {
      for (const { attributeName, target } of changes) {
        if (attributeName === "data-book-pagination-ready") {
          read();
        } else if (target instanceof HTMLElement && target.matches("[data-book-preview-surface]")) {
          if (target.hasAttribute("data-view-dragging")) {
            onRotation?.(null);
          } else {
            // InteractiveBook owns the drag. Save its final pose so reselecting
            // the previous preset changes the tilt/rotation props again.
            const tilt = parseFloat(target.style.getPropertyValue("--book-preview-pitch"));
            const yaw = parseFloat(target.style.getPropertyValue("--book-preview-yaw"));
            if (Number.isFinite(tilt) && Number.isFinite(yaw)) onRotation?.({ tilt, rotation: -yaw });
          }
        }
      }
    });
    observer.observe(wrapper, {
      subtree: true, attributes: true, attributeFilter: ["data-book-pagination-ready", "data-view-dragging"],
    });
    return () => observer.disconnect();
  }, [onRotation]);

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

  const startPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (event.pointerType !== "touch") coverTouch.current = null;
    else if (event.isPrimary) coverTouch.current = { x: event.clientX, y: event.clientY, intent: "pending" };
    else if (coverTouch.current) coverTouch.current.intent = "native";
  };

  const filterTouchMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const touch = coverTouch.current;
    if (event.pointerType !== "touch" || !touch) return;
    const dx = Math.abs(event.clientX - touch.x);
    const dy = Math.abs(event.clientY - touch.y);
    if (touch.intent === "pending" && Math.max(dx, dy) >= TOUCH_DRAG_SLOP) {
      touch.intent = dx > dy ? "rotate" : "native";
    }
    // Leave scrolling and pinching to the browser. Forward a deliberate
    // horizontal drag to the book with its original pointer-down coordinates.
    if (touch.intent !== "rotate") event.stopPropagation();
  };

  return (
    <div
      ref={wrapperRef}
      className={`shelf-book-3d${ready ? " is-ready" : ""}`}
      onPointerDown={startPointer}
      onPointerMoveCapture={filterTouchMove}
      onPointerMove={stopPointer}
      onPointerUp={stopPointer}
      onPointerCancel={stopPointer}
      onClickCapture={(event) => {
        if (event.detail && coverTouch.current?.intent === "native") {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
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
