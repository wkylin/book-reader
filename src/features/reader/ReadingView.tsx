import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Bookmark, Check, Highlighter, ListTree, Minimize2, NotebookPen, Quote, SlidersHorizontal, Undo2, X } from "lucide-react";
import {
  chapterForLocation, clampLocation, compareLocations, getBookAnnotations,
  initialReadingLocation, locationLabel, locationProgress,
  type BookMeta, type ReaderAnnotation, type ReadingLocation,
} from "@/domain/book";
import { getEffectiveSettings, READER_THEMES, type ReaderSettings } from "@/domain/reader";
import { useReaderStore } from "@/store/readerStore";
import { BookRenderer } from "@/features/reader/BookRenderer";
import { ReaderNavigation } from "@/features/reader/ReaderNavigation";
import { ReaderSettingsPanel } from "@/features/reader/ReaderSettingsPanel";
import { ReaderBookmarks, type ReaderTextSelection } from "@/features/reader/ReaderBookmarks";
import { createAnnotation } from "@/features/reader/readerAnnotations";
import { ReaderPanel, type ReaderPanelKind } from "@/features/reader/ReaderPanel";
import { ReaderRibbon } from "@/features/reader/ReaderRibbon";
import { openingBookTransform, type BookTransitionOrigin } from "@/app/bookTransition";
import "./ReadingView.css";

const BOOK_TRANSITION_MS = 550;

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

interface ReaderNotice {
  message: string;
  undo?: () => void;
}

interface VisibleSelection extends ReaderTextSelection {
  x: number;
  y: number;
}

function ReaderSession({ book, origin }: { book: BookMeta; origin: BookTransitionOrigin | null }) {
  const closeBook = useReaderStore((state) => state.closeBook);
  const globalSettings = useReaderStore((state) => state.settings);
  const setSettings = useReaderStore((state) => state.setSettings);
  const setBookSettings = useReaderStore((state) => state.setBookSettings);
  const resetSettings = useReaderStore((state) => state.resetSettings);
  const resetBookSettings = useReaderStore((state) => state.resetBookSettings);
  const setReadingLocation = useReaderStore((state) => state.setReadingLocation);
  const toggleBookmarkAtLocation = useReaderStore((state) => state.toggleBookmarkAtLocation);
  const addAnnotation = useReaderStore((state) => state.addAnnotation);
  const updateAnnotation = useReaderStore((state) => state.updateAnnotation);
  const removeAnnotation = useReaderStore((state) => state.removeAnnotation);

  const settings = getEffectiveSettings(book, globalSettings);
  const theme = READER_THEMES[settings.theme];
  const [location, setLocation] = useState(() => initialReadingLocation(book));
  const [returnLocation, setReturnLocation] = useState<ReadingLocation | null>(null);
  const [jumpRequest, setJumpRequest] = useState<{ location: ReadingLocation; nonce: number } | null>(null);
  const [panel, setPanel] = useState<ReaderPanelKind | null>(null);
  const [pinDirectory, setPinDirectory] = useState(false);
  const [scope, setScope] = useState<"global" | "book">(() =>
    Object.keys(book.readingSettings ?? {}).length ? "book" : "global"
  );
  const [bookmarkTab, setBookmarkTab] = useState<ReaderAnnotation["kind"]>("bookmark");
  const [noteSelection, setNoteSelection] = useState<ReaderTextSelection | null>(null);
  const [selection, setSelection] = useState<VisibleSelection | null>(null);
  const [notice, setNotice] = useState<ReaderNotice | null>(null);
  const [readerReady, setReaderReady] = useState(false);
  const [flightComplete, setFlightComplete] = useState(false);
  const [fullscreen, setFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const prefersReducedMotion = useReducedMotion();
  const mobile = useMediaQuery("(max-width: 700px)");
  const wide = useMediaQuery("(min-width: 1180px)");
  const reducedMotion = Boolean(prefersReducedMotion) || settings.reducedMotion;
  const pinned = panel === "toc" && pinDirectory && wide;
  const showPages = readerReady && (reducedMotion || flightComplete);
  const focusMode = settings.focusMode && !panel;
  const stageRef = useRef<HTMLDivElement>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const jumpSeq = useRef(0);
  const saved = getBookAnnotations(book);
  const currentBookmark = saved.find((annotation) =>
    annotation.kind === "bookmark" && compareLocations(annotation.location, location) === 0
  );
  const chapter = chapterForLocation(book, location)?.label;
  const chapterLabel = chapter && chapter !== book.title && !/^Page\s+\d+$/i.test(chapter) ? chapter : "";
  const locationText = locationLabel(book, location);
  const progress = Math.round((book.lastLocation && compareLocations(book.lastLocation, location) === 0
    ? book.progress : locationProgress(book, location)) * 100);

  const onReady = useCallback(() => setReaderReady(true), []);
  const onLocationChange = useCallback((next: ReadingLocation, completed?: boolean) => {
    setLocation((current) => compareLocations(current, next) === 0 ? current : next);
    setReadingLocation(book.id, next, completed);
  }, [book.id, setReadingLocation]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setFlightComplete(true), BOOK_TRANSITION_MS + 250);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (panel || !lastTriggerRef.current) return;
    lastTriggerRef.current.focus({ preventScroll: true });
    lastTriggerRef.current = null;
  }, [panel]);

  const clearSelection = useCallback(() => {
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  }, []);

  useEffect(() => {
    if (!selection) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest(".reader-selection-tools")) return;
      setSelection(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      clearSelection();
    };
    document.addEventListener("pointerdown", dismiss, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [selection, clearSelection]);

  const closePanel = useCallback(() => {
    setPanel(null);
    setNoteSelection(null);
  }, []);

  const openPanel = (next: ReaderPanelKind, trigger: HTMLButtonElement) => {
    clearSelection();
    if (panel === next) {
      closePanel();
      return;
    }
    lastTriggerRef.current = trigger;
    setNoteSelection(null);
    if (next === "bookmarks") setBookmarkTab("bookmark");
    if (next === "settings") setScope(Object.keys(book.readingSettings ?? {}).length ? "book" : "global");
    setPanel(next);
  };

  const jumpTo = (requested: ReadingLocation, remember = true) => {
    const next = clampLocation(book, requested);
    if (remember && compareLocations(location, next) !== 0) setReturnLocation(location);
    jumpSeq.current += 1;
    setJumpRequest({ location: next, nonce: jumpSeq.current });
    onLocationChange(next);
    clearSelection();
    if (!pinned) closePanel();
  };

  const removeRecord = (id: string) => {
    const record = saved.find((annotation) => annotation.id === id);
    if (!record) return;
    removeAnnotation(book.id, id);
    setNotice({
      message: record.kind === "bookmark" ? "书签已取下" : "阅读记录已删除",
      undo: () => addAnnotation(book.id, record),
    });
  };

  const toggleCurrentBookmark = () => {
    if (currentBookmark) {
      removeRecord(currentBookmark.id);
      return;
    }
    toggleBookmarkAtLocation(book.id, location);
    setNotice({ message: "已夹上书签" });
  };

  const saveRecord = (annotation: ReaderAnnotation) => {
    addAnnotation(book.id, annotation);
    setNotice({
      message: annotation.kind === "highlight" ? "已高亮文字" :
        annotation.kind === "excerpt" ? "已保存摘录" : "笔记已保存",
      undo: () => removeAnnotation(book.id, annotation.id),
    });
  };

  const onTextSelection = useCallback((text: ReaderTextSelection) => {
    if (panel && !pinned) return;
    if (!text.quote.trim() || text.endOffset <= text.location.offset) return;
    const native = window.getSelection();
    const rect = native?.rangeCount ? native.getRangeAt(0).getBoundingClientRect() : null;
    const half = Math.min(145, window.innerWidth / 2 - 8);
    const x = Math.max(half + 6, Math.min(window.innerWidth - half - 6, rect ? rect.left + rect.width / 2 : window.innerWidth / 2));
    const y = Math.max(57, Math.min(window.innerHeight - 92, rect ? rect.top - 52 : window.innerHeight - 130));
    setSelection({ ...text, x, y });
  }, [panel, pinned]);

  const saveSelection = (kind: "highlight" | "excerpt") => {
    if (!selection) return;
    saveRecord(createAnnotation({
      kind, location: selection.location, endOffset: selection.endOffset,
      quote: selection.quote, color: kind === "highlight" ? "gold" : "moss",
    }));
    clearSelection();
  };

  const noteFromSelection = () => {
    if (!selection) return;
    setNoteSelection({ location: selection.location, endOffset: selection.endOffset, quote: selection.quote });
    setBookmarkTab("note");
    setPanel("bookmarks");
    clearSelection();
  };

  const changeSettings = (changes: Partial<ReaderSettings>) => {
    if (scope === "book") setBookSettings(book.id, changes);
    else setSettings(changes);
  };

  const resetPreference = () => {
    if (scope === "book") resetBookSettings(book.id);
    else resetSettings();
    setNotice({ message: scope === "book" ? "已恢复全局阅读偏好" : "已恢复默认阅读设置" });
  };

  const leaveFocusMode = () => {
    if (book.readingSettings?.focusMode !== undefined) setBookSettings(book.id, { focusMode: false });
    else setSettings({ focusMode: false });
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        changeSettings({ focusMode: true });
        setNotice({ message: "已开启专注阅读" });
      }
    } catch {
      changeSettings({ focusMode: true });
      setNotice({ message: "已开启专注阅读" });
    }
  };

  const themeStyle = {
    "--reader-bg": theme.bg,
    "--reader-text": theme.text,
    "--reader-panel": theme.panel,
    "--reader-border": theme.border,
    "--reader-muted": theme.muted,
    "--reader-accent": theme.accent,
    "--reader-paper": theme.paper,
    "--reader-paper-text": theme.paperText,
    colorScheme: settings.theme === "day" || settings.theme === "sepia" ? "light" : "dark",
  } as React.CSSProperties;
  const initialBookTransform = openingBookTransform(origin, window.innerWidth, window.innerHeight);

  const toolbarItems = [
    { kind: "toc", label: "目录", icon: ListTree },
    { kind: "bookmarks", label: "书签", icon: Bookmark },
    { kind: "settings", label: "设置", icon: SlidersHorizontal },
  ] as const;

  return (
    <>
      <motion.div className={`reader-shell${focusMode ? " is-focus-mode" : ""}${reducedMotion ? " is-reduced-motion" : ""}`}
        style={themeStyle} initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }}
        transition={{ duration: reducedMotion ? 0 : .3, delay: reducedMotion ? 0 : .16 }}>
        {!showPages && <span className="sr-only" role="status">正在载入书籍</span>}
        {!focusMode && (
          <header className="reader-toolbar">
            <button type="button" className="reader-shelf-back" onClick={closeBook} title="返回书架">
              <ArrowLeft size={19} aria-hidden="true" /><span>书架</span>
            </button>
            <div className="reader-toolbar-book">
              <strong title={book.title}>{book.title}</strong>
              <span title={chapterLabel || locationText}>{chapterLabel || locationText}<i aria-hidden="true" />{progress}%</span>
            </div>
            <nav className="reader-toolbar-actions" aria-label="阅读工具">
              {toolbarItems.map(({ kind, label, icon: Icon }) => (
                <button type="button" key={kind} className={`reader-toolbar-button${panel === kind ? " is-active" : ""}`}
                  aria-label={kind === "bookmarks" && currentBookmark ? "书签，当前位置已夹签" : label}
                  aria-expanded={panel === kind} aria-controls={panel === kind ? "reader-panel" : undefined}
                  title={label} onClick={(event) => openPanel(kind, event.currentTarget)}>
                  <Icon size={20} fill={kind === "bookmarks" && currentBookmark ? "currentColor" : "none"} strokeWidth={1.75} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </header>
        )}
        {focusMode && (
          <button type="button" className="reader-exit-focus" onClick={leaveFocusMode} aria-label="退出专注阅读" title="退出专注阅读">
            <Minimize2 size={18} aria-hidden="true" /><span>退出专注</span>
          </button>
        )}

        <div className={`reader-body${pinned ? " is-directory-pinned" : ""}`}>
          <div className="reader-stage">
            <div ref={stageRef} className="reader-stage-inner"
              style={{ opacity: showPages ? 1 : 0 }} inert={!showPages || (!!panel && !pinned)}>
              <BookRenderer book={book} location={location} settings={reducedMotion === settings.reducedMotion ? settings : { ...settings, reducedMotion }} onLocationChange={onLocationChange}
                onReady={onReady} jumpRequest={jumpRequest} keyboardEnabled={(!panel || pinned) && !selection}
                onTextSelection={onTextSelection} onTiltChange={(tilt) => changeSettings({ tilt })} onClose={closeBook} />
              {showPages && !focusMode && (!panel || pinned) && (
                <ReaderRibbon stageRef={stageRef} active={Boolean(currentBookmark)} onToggle={toggleCurrentBookmark} />
              )}
            </div>
          </div>
          {returnLocation && !panel && !focusMode && (
            <button type="button" className="reader-return-location" onClick={() => {
              const previous = returnLocation;
              setReturnLocation(null);
              jumpTo(previous, false);
            }} title={`返回 ${locationLabel(book, returnLocation)}`}>
              <Undo2 size={18} aria-hidden="true" /><span>返回刚才位置</span>
            </button>
          )}

          <AnimatePresence initial={false}>
            {panel && (
              <ReaderPanel kind={panel} bookTitle={book.title} mobile={mobile} wide={wide} pinned={pinned}
                reducedMotion={reducedMotion} onClose={closePanel} onTogglePin={() => setPinDirectory((current) => !current)}>
                {panel === "toc" && <ReaderNavigation book={book} location={location} onJump={jumpTo} />}
                {panel === "bookmarks" && <ReaderBookmarks book={book} location={location} initialTab={bookmarkTab}
                  initialSelection={noteSelection} onJump={jumpTo} onToggleBookmark={toggleCurrentBookmark}
                  onAdd={saveRecord} onUpdate={(id, changes) => { updateAnnotation(book.id, id, changes); setNotice({ message: "已保存修改" }); }}
                  onRemove={removeRecord} />}
                {panel === "settings" && <>
                  <ReaderSettingsPanel book={book} settings={scope === "global" ? globalSettings : settings}
                    scope={scope} onScopeChange={setScope} onChange={changeSettings} onReset={resetPreference}
                    onFullscreen={() => void toggleFullscreen()} />
                  {fullscreen && <button type="button" className="reader-fullscreen-exit" onClick={() => void toggleFullscreen()}>
                    <Minimize2 size={16} aria-hidden="true" />退出全屏
                  </button>}
                </>}
              </ReaderPanel>
            )}
          </AnimatePresence>
        </div>

        {selection && (!panel || pinned) && (
          <div className="reader-selection-tools" role="group" aria-label="标记选中文字" style={{ left: selection.x, top: selection.y }}>
            <button type="button" onClick={() => saveSelection("highlight")}><Highlighter size={17} aria-hidden="true" />高亮</button>
            <button type="button" onClick={() => saveSelection("excerpt")}><Quote size={17} aria-hidden="true" />摘录</button>
            <button type="button" onClick={noteFromSelection}><NotebookPen size={17} aria-hidden="true" />笔记</button>
            <button type="button" aria-label="关闭文字工具" onClick={clearSelection}><X size={15} aria-hidden="true" /></button>
          </div>
        )}

        <AnimatePresence>
          {notice && (
            <motion.div className="reader-notice" role="status" initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: reducedMotion ? 0 : .18 }}>
              <Check size={17} aria-hidden="true" /><span>{notice.message}</span>
              {notice.undo && <button type="button" onClick={() => { notice.undo?.(); setNotice(null); }}>撤销</button>}
              <button type="button" aria-label="关闭提示" onClick={() => setNotice(null)}><X size={16} aria-hidden="true" /></button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <div className="reader-transition-layer" aria-hidden="true">
        {reducedMotion ? !showPages && (
          <div className="reader-transition-book"><img src={book.cover} alt="" /></div>
        ) : (
          <motion.div className="reader-transition-book" initial={initialBookTransform}
            animate={{ x: 0, y: 0, scale: 1, rotateY: 0, opacity: showPages ? 0 : 1 }}
            onAnimationComplete={() => setFlightComplete(true)}
            transition={{
              default: { duration: BOOK_TRANSITION_MS / 1000, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.2, ease: "easeOut" },
            }}>
            <motion.img src={book.cover} alt="" initial={false} animate={{ rotateY: showPages ? -28 : 0 }}
              transition={{ duration: .2, ease: "easeOut" }} style={{ transformOrigin: "left center" }} />
          </motion.div>
        )}
      </div>
    </>
  );
}

export const ReadingView: React.FC<{ origin: BookTransitionOrigin | null }> = ({ origin }) => {
  const activeBookId = useReaderStore((state) => state.activeBookId);
  const book = useReaderStore((state) =>
    state.library.find((entry) => entry.id === activeBookId) ?? state.sampleLibrary.find((entry) => entry.id === activeBookId)
  );
  return book ? <ReaderSession key={book.id} book={book} origin={origin} /> : null;
};
