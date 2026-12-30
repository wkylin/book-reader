import React, { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Bookmark, BookOpen, LibraryBig, Plus, RefreshCw, RotateCcw, Search, X } from "lucide-react";
import readingNookIllustration from "@/assets/reading-nook.webp";
import { getBookAnnotations, type BookMeta, type ShelfBook } from "@/domain/book";
import { useReaderStore, type ShelfSource } from "@/store/readerStore";
import { FormatSelect } from "@/features/shelf/components/FormatSelect";
import { LibraryBackupControls } from "./components/LibraryBackupControls";
import { RemoveBookDialog } from "./components/RemoveBookDialog";
import { recentPersonalBook, resumePosition } from "./bookPreview";
import { flushSync } from "react-dom";
import { ShelfBookCard } from "@/features/shelf/components/ShelfBookCard";
import { ShelfDetail } from "@/features/shelf/ShelfDetail";
import {
  clamp,
  computeShelfGeometry,
  SHELF_BOOK_VIEW_PRESETS,
  SHELF_MAX_SHOWCASE_HEIGHT,
  shelfBookAngle,
  shelfBookShape,
  shelfDragIndex,
  shelfScrollTarget,
  type ShelfBookAngle,
  type ShelfGeometry,
  type ShelfBookViewPreset,
} from "@/features/shelf/shelfGeometry";
import "@/features/shelf/shelf.css";

const ImportModal = lazy(() => import("./components/ImportModal").then((module) => ({ default: module.ImportModal })));

let webglSupport: boolean | undefined;
function supportsWebGL(): boolean {
  if (webglSupport !== undefined) return webglSupport;
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    webglSupport = Boolean(context);
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

interface RemovedBook {
  book: BookMeta;
  source: ShelfSource;
  index: number;
}

const INITIAL_SHELF_GEOMETRY = computeShelfGeometry(1280, SHELF_MAX_SHOWCASE_HEIGHT);
const shelfStageStyle = { "--shelf-max-height": `${SHELF_MAX_SHOWCASE_HEIGHT}px` } as React.CSSProperties;
const SHELF_DRAG_SLOP = 8;

interface ShelfDrag {
  pointerId: number;
  startX: number;
  startY: number;
  startIndex: number;
  selectedIndex: number;
  stepWidth: number;
  axis: "horizontal" | "vertical" | null;
}

function matchesFilter(book: { title: string; format: string }, query: string, format: string): boolean {
  return book.title.toLocaleLowerCase().includes(query) && (format === "all" || book.format === format);
}

export const ShelfView: React.FC = React.memo(() => {
  const ownLibrary = useReaderStore((state) => state.library);
  const sampleLibrary = useReaderStore((state) => state.sampleLibrary);
  const storedSource = useReaderStore((state) => state.shelfSource);
  const setShelfSource = useReaderStore((state) => state.setShelfSource);
  const resetSampleLibrary = useReaderStore((state) => state.resetSampleLibrary);
  const openBook = useReaderStore((state) => state.openBook);
  const addBook = useReaderStore((state) => state.addBook);
  const removeBook = useReaderStore((state) => state.removeBook);
  const view = useReaderStore((state) => state.view);
  const [showImport, setShowImport] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<ShelfBook | null>(null);
  const [removed, setRemoved] = useState<RemovedBook[]>([]);
  const importTrigger = useRef<HTMLElement | null>(null);
  const closeImport = useCallback(() => {
    setShowImport(false);
    requestAnimationFrame(() => importTrigger.current?.focus({ preventScroll: true }));
  }, []);
  const beginImport = (event: React.MouseEvent<HTMLButtonElement>) => {
    importTrigger.current = event.currentTarget;
    setShowImport(true);
  };
  const [isEditing, setIsEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [webglAvailable] = useState(supportsWebGL);
  const [sceneBookId, setSceneBookId] = useState<string | null>(null);
  const [sceneReadyId, setSceneReadyId] = useState<string | null>(null);
  const [angleOverride, setAngleOverride] = useState<{
    bookId: string;
    preset: string | null;
    tilt: number;
    rotation: number;
  } | null>(null);
  const [geometry, setGeometry] = useState<ShelfGeometry>(INITIAL_SHELF_GEOMETRY);
  const [stageWidth, setStageWidth] = useState(0);
  const showcaseRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const centeredViewRef = useRef<string | null>(null);
  const pendingFocusRef = useRef(false);
  const shelfDragRef = useRef<ShelfDrag | null>(null);
  const suppressShelfClickRef = useRef(false);

  const activeSource: ShelfSource = storedSource ?? (ownLibrary.length ? "mine" : "sample");
  const sourceBooks = activeSource === "sample" ? sampleLibrary : ownLibrary;
  const formats = [
    ...new Set(
      sourceBooks.map((book) => book.format),
    ),
  ].sort();
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visibleBooks = useMemo(
    () => sourceBooks.filter((book) => matchesFilter(book, normalizedQuery, format)),
    [sourceBooks, normalizedQuery, format],
  );
  const shapes = useMemo(() => visibleBooks.map((book) => shelfBookShape(book)), [visibleBooks]);
  const hasVisibleBooks = visibleBooks.length > 0;
  const recent = useMemo(() => recentPersonalBook(ownLibrary), [ownLibrary]);
  const activeBook = visibleBooks.find((book) => book.id === activeId)
    ?? (activeSource === "mine" && recent && visibleBooks.includes(recent) ? recent : visibleBooks[0]) ?? null;
  const activeBookId = activeBook?.id ?? null;
  const activeIndex = activeBook ? visibleBooks.findIndex((book) => book.id === activeBook.id) : -1;
  const activeViewKey = activeBookId ? `${activeBookId}:${previewOpen ? "preview" : "shelf"}` : null;
  const readingCount = sourceBooks.filter((book) => book.progress > 0).length;
  const bookmarkCount = sourceBooks.reduce((count, book) =>
    count + getBookAnnotations(book).filter((entry) => entry.kind === "bookmark").length, 0);
  const isFilteredEmpty = sourceBooks.length > 0 && !activeBook;
  const isEmptySample = sourceBooks.length === 0 && activeSource === "sample";
  const activeAngle = activeBook
    ? angleOverride?.bookId === activeBook.id
      ? { tilt: angleOverride.tilt, rotation: angleOverride.rotation }
      : shelfBookAngle()
    : null;
  const activePreset = activeBook && angleOverride?.bookId === activeBook.id ? angleOverride.preset : null;
  const sceneEnabled = Boolean(activeBookId) && !isEditing && !isDragging && view === "shelf" && webglAvailable;
  const activeSceneBookId = sceneEnabled && sceneBookId === activeBookId ? sceneBookId : null;
  const controlsVisible = Boolean(activeBook && activeSceneBookId && !previewOpen && sceneReadyId === activeBook.id);

  useEffect(() => {
    if (removed.length) undoButton.current?.focus({ preventScroll: true });
  }, [removed.length]);

  useEffect(() => {
    if (!sceneEnabled || !activeBookId) return;
    type IdleWindow = Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    const idleWindow = window as IdleWindow;
    let idleHandle: number | undefined;
    const timer = window.setTimeout(() => {
      const mount = () => setSceneBookId(activeBookId);
      if (typeof idleWindow.requestIdleCallback === "function") {
        idleHandle = idleWindow.requestIdleCallback(mount, { timeout: 350 });
      } else {
        mount();
      }
    }, 160);
    return () => {
      window.clearTimeout(timer);
      if (idleHandle !== undefined && typeof idleWindow.cancelIdleCallback === "function") {
        idleWindow.cancelIdleCallback(idleHandle);
      }
    };
  }, [sceneEnabled, activeBookId]);

  const handleSceneReadyChange = (bookId: string, ready: boolean) => {
    setSceneReadyId((current) => (ready ? bookId : current === bookId ? null : current));
  };

  const handleSceneRotation = useCallback((angle: ShelfBookAngle | null) => {
    if (!activeBookId) return;
    setAngleOverride((current) => {
      if (angle) return { bookId: activeBookId, preset: null, ...angle };
      return current?.bookId === activeBookId && current.preset ? { ...current, preset: null } : current;
    });
  }, [activeBookId]);

  const applyAnglePreset = (preset: ShelfBookViewPreset) => {
    if (!activeBook) return;
    setAngleOverride({ bookId: activeBook.id, preset: preset.id, tilt: preset.tilt, rotation: preset.rotation });
  };

  useLayoutEffect(() => {
    const element = showcaseRef.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const next = computeShelfGeometry(rect.width, rect.height);
      setStageWidth(Math.round(rect.width));
      setGeometry((previous) => (
        previous.coverHeight === next.coverHeight &&
        previous.coverWidth === next.coverWidth &&
        previous.spineWidth === next.spineWidth &&
        previous.rowPadding === next.rowPadding &&
        previous.activeGap === next.activeGap &&
        previous.previewWidth === next.previewWidth &&
        previous.previewHeight === next.previewHeight
          ? previous
          : next
      ));
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasVisibleBooks]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    // A regular wheel browses the shelf row; selection stays under the reader's control.
    const onWheel = (event: WheelEvent) => {
      if (
        event.ctrlKey || event.metaKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        scroller.scrollWidth <= scroller.clientWidth
      ) return;
      const previous = scroller.scrollLeft;
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroller.clientWidth : 1;
      scroller.scrollLeft += event.deltaY * multiplier;
      if (scroller.scrollLeft !== previous) event.preventDefault();
    };
    scroller.addEventListener("wheel", onWheel, { passive: false });
    return () => scroller.removeEventListener("wheel", onWheel);
  }, [hasVisibleBooks, activeSource]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !activeBookId || activeIndex < 0) {
      centeredViewRef.current = null;
      return;
    }
    const target = shelfScrollTarget(shapes, activeIndex, geometry, scroller.clientWidth, previewOpen);
    const reduceMotion = typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animate = centeredViewRef.current !== null &&
      centeredViewRef.current !== activeViewKey &&
      !isDragging &&
      !reduceMotion;
    centeredViewRef.current = activeViewKey;
    const frame = requestAnimationFrame(() => {
      scroller.scrollTo({ left: target, behavior: animate ? "smooth" : "auto" });
    });
    return () => cancelAnimationFrame(frame);
  }, [activeBookId, activeIndex, activeViewKey, geometry, previewOpen, shapes, stageWidth, isDragging]);

  useEffect(() => {
    if (!pendingFocusRef.current) return;
    pendingFocusRef.current = false;
    const selector = previewOpen
      ? ".shelf-book.is-active .shelf-preview-read"
      : ".shelf-book.is-active .shelf-book-trigger";
    scrollerRef.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  }, [activeBookId, previewOpen]);

  useEffect(() => {
    if (!previewOpen || view !== "shelf") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const target = event.target;
      if (target instanceof Element && target.closest('[role="dialog"]')) return;
      pendingFocusRef.current = true;
      setPreviewOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [previewOpen, view]);

  useEffect(() => {
    if (!previewOpen || view !== "shelf") return;
    // The shelf handles its own clicks after distinguishing a tap from a drag.
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // The reader is a sibling overlay; clicks inside it must not close the preview underneath.
      if (!target.closest(".library-shell")) return;
      if (target.closest(
        ".shelf-scroll, .shelf-detail-open, .shelf-detail-arrow, .shelf-detail-toggle, .import-dialog",
      )) return;
      if (target.closest(".library-shelf-stage")) pendingFocusRef.current = true;
      setPreviewOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [previewOpen, view]);

  const selectIndex = (nextIndex: number) => {
    const nextBook = visibleBooks[nextIndex];
    if (!nextBook) return;
    setActiveId(nextBook.id);
  };

  const handleShelfPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;

    shelfDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startIndex: activeIndex,
      selectedIndex: activeIndex,
      stepWidth: Math.max(48, geometry.spineWidth * 1.5),
      axis: null,
    };
  };

  const handleShelfPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = shelfDragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;

    if (!drag.axis) {
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SHELF_DRAG_SLOP) return;
      drag.axis = Math.abs(deltaX) > Math.abs(deltaY) ? "horizontal" : "vertical";
      suppressShelfClickRef.current = true;
      if (drag.axis === "horizontal") {
        // Capture after recognizing a drag so ordinary button clicks keep their targets.
        event.currentTarget.setPointerCapture(event.pointerId);
        setIsDragging(true);
      }
    }

    if (drag.axis !== "horizontal") return;
    // Keep the scale anchored to the book that was selected when dragging began.
    const position = drag.startIndex - deltaX / drag.stepWidth;
    const nextIndex = shelfDragIndex(position, drag.selectedIndex, visibleBooks.length);
    if (nextIndex !== drag.selectedIndex) {
      drag.selectedIndex = nextIndex;
      pendingFocusRef.current = false;
      selectIndex(nextIndex);
    }

    const beyondEdge = position < 0 || position > visibleBooks.length - 1;
    const offset = clamp(
      (nextIndex - position) * drag.stepWidth * (beyondEdge ? 0.2 : 0.4),
      -24,
      24,
    );
    event.currentTarget.style.setProperty("--shelf-drag-offset", `${offset}px`);
  };

  const clearShelfDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (shelfDragRef.current?.pointerId !== event.pointerId) return;
    shelfDragRef.current = null;
    setIsDragging(false);
    event.currentTarget.style.removeProperty("--shelf-drag-offset");
  };

  const handleShelfPointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) clearShelfDrag(event);
  };

  const handleShelfLostPointerCapture = (event: React.PointerEvent<HTMLDivElement>) => {
    // Touch may transfer implicit pointer capture from a child button to the shelf.
    if (event.target === event.currentTarget) clearShelfDrag(event);
  };

  const handleShelfClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressShelfClickRef.current || event.detail === 0) return;
    suppressShelfClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const handleShelfKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (visibleBooks.length < 2) return;
    let nextIndex = activeIndex;
    if (event.key === "ArrowLeft") nextIndex = Math.max(0, activeIndex - 1);
    else if (event.key === "ArrowRight") nextIndex = Math.min(visibleBooks.length - 1, activeIndex + 1);
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = visibleBooks.length - 1;
    else return;
    event.preventDefault();
    if (nextIndex === activeIndex) return;
    pendingFocusRef.current = true;
    selectIndex(nextIndex);
  };

  const handleShelfClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!previewOpen) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    // Reading has its own handler; the click should not move focus back to the shelf.
    if (target.closest(".shelf-preview-read")) return;
    // The trash button deletes through its own handler.
    if (target.closest(".shelf-book-remove")) return;
    // Clicking another spine pulls that book out through its own click handler.
    if (target.closest(".shelf-book:not(.is-active) .shelf-book-trigger")) return;
    // Anywhere else in the showcase, including the open book itself, closes the preview.
    pendingFocusRef.current = true;
    setPreviewOpen(false);
  };

  const switchSource = (next: ShelfSource) => {
    if (next === activeSource) return;
    pendingFocusRef.current = false;
    centeredViewRef.current = null;
    setShelfSource(next);
    setQuery("");
    setFormat("all");
    setActiveId(null);
    setPreviewOpen(false);
    setIsEditing(false);
  };

  const clearFilters = () => {
    pendingFocusRef.current = false;
    setQuery("");
    setFormat("all");
    setActiveId(null);
    setPreviewOpen(false);
  };

  const restoreSampleShelf = () => {
    pendingFocusRef.current = false;
    centeredViewRef.current = null;
    resetSampleLibrary();
    setShelfSource("sample");
    setQuery("");
    setFormat("all");
    setActiveId(null);
    setPreviewOpen(false);
    setIsEditing(false);
  };

  const handleQueryChange = (nextQuery: string) => {
    const selected = activeId ? sourceBooks.find((book) => book.id === activeId) : null;
    pendingFocusRef.current = false;
    setQuery(nextQuery);
    setPreviewOpen(false);
    if (selected && !matchesFilter(selected, nextQuery.trim().toLocaleLowerCase(), format)) {
      setActiveId(null);
    }
  };

  const handleFormatChange = (nextFormat: string) => {
    const selected = activeId ? sourceBooks.find((book) => book.id === activeId) : null;
    pendingFocusRef.current = false;
    setFormat(nextFormat);
    setPreviewOpen(false);
    if (selected && !matchesFilter(selected, normalizedQuery, nextFormat)) {
      setActiveId(null);
    }
  };

  const handleRemove = (book: BookMeta) => {
    const id = book.id;
    const index = sourceBooks.findIndex((item) => item.id === id);
    setPendingRemoval(null);
    if (index < 0) return;
    setRemoved((history) => [...history, { book, source: activeSource, index }]);
    if (sourceBooks.length <= 1 && activeBookId === id) setIsEditing(false);
    removeBook(id);
    if (activeBookId === id) setPreviewOpen(false);
    setActiveId((current) => (current === id ? null : current));
  };

  const undoRemove = () => {
    const entry = removed.at(-1);
    if (!entry) return;
    useReaderStore.getState().restoreBook(entry.book, entry.source, entry.index);
    setRemoved((history) => history.slice(0, -1));
    setShelfSource(entry.source);
    setQuery("");
    setFormat("all");
    setActiveId(entry.book.id);
    setPreviewOpen(false);
  };

  const handleAddBook = (book: BookMeta) => {
    addBook(book);
    pendingFocusRef.current = false;
    centeredViewRef.current = null;
    setShelfSource("mine");
    setQuery("");
    setFormat("all");
    setPreviewOpen(false);
    setIsEditing(false);
    setActiveId(book.id);
  };

  const handleSelect = (bookId: string) => {
    pendingFocusRef.current = false;
    setPreviewOpen(false);
    setActiveId(bookId);
  };

  const openPreviewFromCard = () => {
    pendingFocusRef.current = true;
    setPreviewOpen(true);
  };

  const togglePreview = () => {
    pendingFocusRef.current = false;
    setPreviewOpen((open) => !open);
  };

  const coverRectFor = (preview: boolean) => {
    const scroller = scrollerRef.current;
    if (!scroller) return null;
    const cover = preview
      ? scroller.querySelector<HTMLElement>(".shelf-book.is-active .shelf-preview-cover")
      : scroller.querySelector<HTMLElement>(".shelf-book.is-active .shelf-book-3d.is-ready [data-book-cover-trigger]")
        ?? scroller.querySelector<HTMLElement>(".shelf-book.is-active .shelf-book-cover");
    const rect = cover?.getBoundingClientRect();
    return rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null;
  };

  const openActiveBook = () => {
    if (!activeBook) return;
    openBook(activeBook.id, coverRectFor(previewOpen));
    setPreviewOpen(false);
  };

  const resumeBook = () => {
    if (!recent) return;
    centeredViewRef.current = null;
    flushSync(() => {
      setShelfSource("mine");
      setActiveId(recent.id);
      setQuery("");
      setFormat("all");
      setPreviewOpen(false);
      setIsEditing(false);
    });
    const scroller = scrollerRef.current;
    if (scroller) {
      const shape = ownLibrary.map((book) => shelfBookShape(book));
      const index = ownLibrary.findIndex((book) => book.id === recent.id);
      scroller.scrollLeft = shelfScrollTarget(shape, index, geometry, scroller.clientWidth, false);
    }
    openBook(recent.id, coverRectFor(false));
  };

  const shelfStyle = {
    "--shelf-cover-h": `${geometry.coverHeight}px`,
    "--shelf-cover-w": `${geometry.coverWidth}px`,
    "--shelf-spine-w": `${geometry.spineWidth}px`,
    "--shelf-active-gap": `${geometry.activeGap}px`,
    "--shelf-preview-w": `${geometry.previewWidth}px`,
    "--shelf-preview-h": `${geometry.previewHeight}px`,
    "--row-pad": `${geometry.rowPadding}px`,
  } as React.CSSProperties;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="library-shell">
      <header className="library-topbar">
        <div className="library-brand">
          <span className="library-brand-mark"><BookOpen size={19} /></span>
          <div>
            <div className="library-brand-name">栖页</div>
            <div className="library-brand-subtitle">你的私人书房</div>
          </div>
        </div>
      </header>
      <main className="library-main" inert={showImport}>
        <section className={`library-intro${recent ? " has-recent" : ""}`}>
          <div className="library-intro-content">
            <h1 className="library-intro-title">在书页间，安放时光。</h1>
            <p className="library-intro-copy">{activeSource === "sample" ? "翻开一篇示例导读，或导入自己的第一本书。" : "为喜欢的书，留一处安静的角落。"}</p>
          </div>
          <img className="library-intro-illustration" src={readingNookIllustration} width={1536} height={1024} alt="" aria-hidden="true" />
          <div className="library-stats" role="group" aria-label={activeSource === "sample" ? "示例书架概况" : "我的书架概况"}>
            <div className="library-stat"><span className="library-stat-value">{sourceBooks.length}</span><span className="library-stat-label">{activeSource === "sample" ? "本示例" : "本藏书"}</span></div>
            {activeSource === "sample" ? <>
              <div className="library-stat"><span className="library-stat-value">{sampleLibrary.filter((book) => book.format !== "cbz").length}</span><span className="library-stat-label">篇导读</span></div>
              <div className="library-stat"><span className="library-stat-value">{sampleLibrary.filter((book) => book.format === "cbz").length}</span><span className="library-stat-label">部漫画</span></div>
            </> : <>
              <div className="library-stat"><span className="library-stat-value">{readingCount}</span><span className="library-stat-label">本有进度</span></div>
              <div className="library-stat"><span className="library-stat-value">{bookmarkCount}</span><span className="library-stat-label">枚书签</span></div>
            </>}
          </div>
          {recent && (
            <button
              type="button"
              className="library-resume"
              onClick={resumeBook}
              aria-label={`继续阅读《${recent.title}》，${resumePosition(recent)}`}
            >
              <span className="library-resume-copy">
                <span className="library-resume-meta">
                  <span className="library-resume-label">继续阅读</span>
                  <span className="library-resume-sep" aria-hidden="true">·</span>
                  <span className="library-resume-location">{resumePosition(recent)}</span>
                </span>
                <span className="library-resume-title">{recent.title}</span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </section>
        <section className="library-section" aria-labelledby="library-title">
          <h2 id="library-title" className="sr-only">{activeSource === "sample" ? "示例书架" : "我的书架"}</h2>
          <div className="library-section-header">
            <div>
              <div className="library-section-heading">
                <div className="library-source-tabs" role="group" aria-label="切换书架">
                  <button
                    type="button"
                    className="library-source-tab"
                    aria-pressed={activeSource === "mine"}
                    onClick={() => switchSource("mine")}
                  >
                    我的书架 <span className="library-source-count">{ownLibrary.length}</span>
                  </button>
                  <button
                    type="button"
                    className="library-source-tab"
                    aria-pressed={activeSource === "sample"}
                    onClick={() => switchSource("sample")}
                  >
                    示例书架 <span className="library-source-count">{sampleLibrary.length}</span>
                  </button>
                </div>
                {(sourceBooks.length > 0 || activeSource === "mine") && (
                  <button type="button" className="library-manage" aria-pressed={isEditing} onClick={() => setIsEditing((editing) => !editing)}>
                    {isEditing ? "完成" : "管理"}
                  </button>
                )}
              </div>
              {isEditing && activeSource === "mine" && <LibraryBackupControls />}
            </div>
            <div className="library-tools">
              <label className="library-search">
                <Search size={17} aria-hidden="true" />
                <span className="sr-only">搜索书名</span>
                <input value={query} onChange={(event) => handleQueryChange(event.target.value)} placeholder="搜索书名" />
              </label>
              <FormatSelect value={format} formats={formats} onChange={handleFormatChange} />
              <button type="button" onClick={beginImport} className="library-import" aria-label="导入书籍">
                <Plus size={17} aria-hidden="true" />
                <span className="library-import-label">导入<span className="library-import-label-suffix">书籍</span></span>
              </button>
            </div>
          </div>
          <div className="library-shelf-stage" style={shelfStageStyle}>
            {activeBook ? (
              <>
                <div
                  ref={showcaseRef}
                  className={`shelf-showcase${isEditing ? " is-editing" : ""}${previewOpen ? " is-previewing" : ""}`}
                  style={shelfStyle}
                >
                  <div
                    ref={scrollerRef}
                    className={`shelf-scroll${visibleBooks.length > 1 ? " is-draggable" : ""}${isDragging ? " is-dragging" : ""}`}
                    role="group"
                    aria-label={previewOpen ? "书架，已展开书本预览，左右拖动或使用左右方向键切换书本" : "书架，左右拖动或使用左右方向键切换书本"}
                    tabIndex={0}
                    onKeyDown={handleShelfKeyDown}
                    onPointerDownCapture={(event) => {
                      // The 3D cover handles its own pointer-down in the bubble phase.
                      if (event.isPrimary && event.button === 0) suppressShelfClickRef.current = false;
                    }}
                    onPointerDown={handleShelfPointerDown}
                    onPointerMove={handleShelfPointerMove}
                    onPointerUp={clearShelfDrag}
                    onPointerCancel={clearShelfDrag}
                    onPointerLeave={handleShelfPointerLeave}
                    onLostPointerCapture={handleShelfLostPointerCapture}
                    onClickCapture={handleShelfClickCapture}
                    onClick={handleShelfClick}
                  >
                    <div className="shelf-row" role="list" aria-label="书架上的书">
                      {visibleBooks.map((book) => {
                        const active = book.id === activeBook.id;
                        return (
                          <ShelfBookCard
                            key={book.id}
                            book={book}
                            geometry={geometry}
                            sample={activeSource === "sample"}
                            active={active}
                            previewOpen={previewOpen}
                            sceneAngle={active && activeSceneBookId === book.id && activeAngle ? activeAngle : undefined}
                            onReadActive={active ? openActiveBook : undefined}
                            onSceneRotation={active ? handleSceneRotation : undefined}
                            onSceneReadyChange={active ? (ready) => handleSceneReadyChange(book.id, ready) : undefined}
                            onSelect={() => handleSelect(book.id)}
                            onPreview={openPreviewFromCard}
                            onRead={(origin) => { openBook(book.id, origin); setPreviewOpen(false); }}
                            onRemove={isEditing ? () => setPendingRemoval(book) : undefined}
                          />
                        );
                      })}
                    </div>
                  </div>
                  {controlsVisible && activeBook && activeAngle && (
                    <div className="shelf-3d-controls" role="group" aria-label="书本 3D 视角">
                      <span className="shelf-3d-hint">横拖旋转 · 点封面阅读</span>
                      {SHELF_BOOK_VIEW_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          className="shelf-3d-preset"
                          aria-pressed={activePreset === preset.id}
                          onClick={() => applyAnglePreset(preset)}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="shelf-plank" aria-hidden="true" />
                </div>
                <ShelfDetail
                  book={activeBook}
                  sample={activeSource === "sample"}
                  index={activeIndex}
                  total={visibleBooks.length}
                  previewOpen={previewOpen}
                  onPrev={() => {
                    pendingFocusRef.current = false;
                    selectIndex(activeIndex - 1);
                  }}
                  onNext={() => {
                    pendingFocusRef.current = false;
                    selectIndex(activeIndex + 1);
                  }}
                  onTogglePreview={togglePreview}
                  onRead={openActiveBook}
                />
              </>
            ) : (
              <>
                <div
                  className={`shelf-showcase shelf-showcase--empty${isFilteredEmpty ? " is-filtered" : ""}${isEmptySample ? " is-sample-empty" : ""}`}
                >
                {!isFilteredEmpty && (
                  <div className="shelf-empty-books" aria-hidden="true">
                    {Array.from({ length: 9 }, (_, index) => (
                      <span key={index} className={`shelf-ghost shelf-ghost--${index + 1}`} />
                    ))}
                  </div>
                )}
                <div className="shelf-empty-card">
                  <span className="shelf-empty-mark" aria-hidden="true">
                    {isFilteredEmpty ? <Search size={19} /> : <BookOpen size={20} />}
                  </span>
                  <span className="shelf-empty-eyebrow">
                    {isFilteredEmpty ? "筛选结果" : isEmptySample ? "示例书架" : "我的书架"}
                  </span>
                  <h3 className="shelf-empty-title">
                    {isFilteredEmpty ? "没有找到这本书" : isEmptySample ? "示例书架空了" : "书架还空着"}
                  </h3>
                  <p className="shelf-empty-copy">
                    {isFilteredEmpty
                      ? "试试其他书名或格式。"
                      : isEmptySample
                        ? "恢复示例书继续体验，或回到我的书架导入自己的书。"
                        : "把你的书放进来，或先逛逛示例书架。"}
                  </p>
                  <div className="library-empty-actions">
                    {isFilteredEmpty ? (
                      <button type="button" className="library-clear" onClick={clearFilters}>
                        <RotateCcw size={13} aria-hidden="true" /> 清除筛选
                      </button>
                    ) : isEmptySample ? (
                      <>
                        <button type="button" className="library-clear" onClick={restoreSampleShelf}>
                          <RefreshCw size={13} aria-hidden="true" /> 恢复示例书架
                        </button>
                        <button type="button" className="library-restore" onClick={() => switchSource("mine")}>
                          <BookOpen size={13} aria-hidden="true" /> 返回我的书架
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="library-clear" onClick={beginImport}>
                          <Plus size={13} aria-hidden="true" /> 导入第一本书
                        </button>
                        {sampleLibrary.length > 0 ? (
                          <button type="button" className="library-restore" onClick={() => switchSource("sample")}>
                            <LibraryBig size={13} aria-hidden="true" /> 查看示例书架
                            <span className="library-action-badge">{sampleLibrary.length} 本</span>
                          </button>
                        ) : (
                          <button type="button" className="library-restore" onClick={restoreSampleShelf}>
                            <RefreshCw size={13} aria-hidden="true" /> 恢复示例书架
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
                  <div className="shelf-plank" aria-hidden="true" />
                </div>
                {/* Mirrors the selected-book panel footprint so the showcase keeps
                    the exact same height whether the shelf is empty or full. */}
                <div className="shelf-detail shelf-detail--placeholder" aria-hidden="true">
                  <div className="shelf-detail-info">
                    <div className="shelf-detail-kicker">
                      <span className="shelf-detail-format">EPUB</span>
                      <span className="shelf-detail-facts">共 4 页 · 1 枚书签</span>
                    </div>
                    <div className="shelf-detail-title">书架还空着</div>
                  </div>
                  <div className="shelf-detail-controls">
                    <span className="shelf-detail-paging">
                      <span className="shelf-detail-index">1 / 16</span>
                      <span className="shelf-detail-arrow" />
                      <span className="shelf-detail-arrow" />
                    </span>
                    <span className="shelf-detail-toggle">关闭</span>
                    <span className="shelf-detail-open">阅读</span>
                  </div>
                  <div className="shelf-detail-progress">
                    <span className="shelf-detail-progress-label">阅读进度 <strong>0%</strong></span>
                    <div className="shelf-detail-track"><span style={{ width: "0%" }} /></div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
        <div className="library-footer"><Bookmark size={14} /> <span>留一页，给自己。</span></div>
      </main>
      {pendingRemoval && <RemoveBookDialog book={pendingRemoval} onCancel={() => setPendingRemoval(null)} onRemove={handleRemove} />}
      {removed.length > 0 && <div className="library-undo" role="status">
        <span>已移除《{removed.at(-1)?.book.title}》</span>
        <button ref={undoButton} type="button" onClick={undoRemove}>撤销</button>
        <button type="button" aria-label="关闭移除提示" onClick={() => setRemoved([])}><X size={16} /></button>
      </div>}
      <Suspense fallback={<span className="sr-only" role="status">正在打开导入窗口…</span>}>
        <AnimatePresence>{showImport && <ImportModal onAdd={handleAddBook} onClose={closeImport} />}</AnimatePresence>
      </Suspense>
    </motion.div>
  );
});
